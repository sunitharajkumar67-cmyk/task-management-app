const express = require('express');
const router = express.Router();
const Project = require('../models/Project');

router.get('/', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, date, assignedTo, assignedEmail, createdBy } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Project name is required' });
    const project = new Project({
      name: name.trim(),
      description: description || '',
      date: date || '',
      assignedTo: assignedTo || '',
      assignedEmail: assignedEmail || '',
      createdBy: createdBy || '',
    });
    res.status(201).json(await project.save());
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { assignedTo, assignedEmail, date } = req.body;
    const update = {};
    if (assignedTo !== undefined) update.assignedTo = assignedTo;
    if (assignedEmail !== undefined) update.assignedEmail = assignedEmail;
    if (date !== undefined) update.date = date;
    const updated = await Project.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Project.findByIdAndDelete(req.params.id);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
