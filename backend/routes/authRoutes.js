const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register (ONLY ONE Admin allowed; everyone else becomes User)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const existingAdmin = await User.findOne({ role: 'Admin' });
    let assignedRole = 'User';
    if (role === 'Admin') {
      if (existingAdmin) {
        return res.status(403).json({
          message: 'Only one Admin account is allowed. Please register as User.',
        });
      }
      assignedRole = 'Admin';
    } else if (!existingAdmin) {
      // Optional: keep as User unless explicitly registering as the single Admin
      assignedRole = 'User';
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: assignedRole,
    });
    await user.save();

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || '', phone: user.phone || '', address: user.address || '', department: user.department || '', bio: user.bio || '',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login (supports optional Admin-only login check)
router.post('/login', async (req, res) => {
  try {
    const { email, password, loginAs } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    if (loginAs === 'Admin' && user.role !== 'Admin') {
      return res.status(403).json({
        message: 'Access denied. Only the single Admin can log in here.',
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || '', phone: user.phone || '', address: user.address || '', department: user.department || '', bio: user.bio || '',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all users (Admin uses this to view members)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Member count summary for Admin Panel
router.get('/stats', async (req, res) => {
  try {
    const totalMembers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ role: 'Admin' });
    const totalUsers = await User.countDocuments({ role: { $ne: 'Admin' } });
    res.json({ totalMembers, totalAdmins, totalUsers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update user role (BLOCKS creating a second Admin)
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (role === 'Admin') {
      const existingAdmin = await User.findOne({
        role: 'Admin',
        _id: { $ne: req.params.id },
      });
      if (existingAdmin) {
        return res.status(403).json({
          message: 'Only one Admin is allowed in this app.',
        });
      }
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role: role === 'Admin' ? 'Admin' : 'User' },
      { new: true }
    ).select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update profile
router.put('/profile/:id', async (req, res) => {
  try {
    const { name, avatar, phone, address, department, bio } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, avatar, phone, address, department, bio },
      { new: true }
    ).select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Change password
router.put('/change-password/:id', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete user (prevent deleting the single Admin)
router.delete('/users/:id', async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (target.role === 'Admin') {
      return res.status(403).json({ message: 'The Admin account cannot be deleted.' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// Google Sign-In / Auto-Register (respects Single Admin rule)
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client('831905114990-hnrast7vhti0rhb8rvegqrgvopch816g.apps.googleusercontent.com');

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: '831905114990-hnrast7vhti0rhb8rvegqrgvopch816g.apps.googleusercontent.com',
    });
    const { email, name, picture } = ticket.getPayload();
    let user = await User.findOne({ email });
    if (!user) {
      const randomPass = await bcrypt.hash(email + Date.now().toString(), 10);
      user = new User({
        name: name || email.split('@')[0],
        email,
        password: randomPass,
        role: 'User',
        avatar: picture || '',
      });
      await user.save();
    }
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || '',
        phone: user.phone || '',
        address: user.address || '',
        department: user.department || '',
        bio: user.bio || '',
      },
    });
  } catch (err) {
    res.status(401).json({ message: 'Google sign-in failed: ' + err.message });
  }
});

module.exports = router;
