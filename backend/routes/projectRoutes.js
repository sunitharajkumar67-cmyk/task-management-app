const express = require('express');
const Project = require('../models/Project');
const router = express.Router();
router.get('/', async (req, res) => res.json(await Project.find().sort({ createdAt: -1 })));
router.post('/', async (req, res) => res.status(201).json(await Project.create(req.body)));
router.delete('/:id', async (req, res) => { await Project.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); });
module.exports = router;
