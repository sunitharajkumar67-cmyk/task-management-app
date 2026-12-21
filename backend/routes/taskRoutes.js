const express = require('express');
const Task = require('../models/Task');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const task = await Task.create({ ...req.body, history: [{ action: 'Task created' }] });
    res.status(201).json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const action = req.body.status ? `Status set to ${req.body.status}` : 'Task updated';
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { ...req.body, $push: { history: { action } } },
      { new: true }
    );
    res.json(task);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.post('/:id/subtasks', async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { $push: { subtasks: { title: req.body.title }, history: { action: `Subtask added: ${req.body.title}` } } },
    { new: true }
  );
  res.json(task);
});

router.patch('/:id/subtasks/:subId', async (req, res) => {
  const task = await Task.findById(req.params.id);
  const sub = task.subtasks.id(req.params.subId);
  if (sub) sub.done = !sub.done;
  await task.save();
  res.json(task);
});

router.post('/:id/comments', async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: { author: req.body.author || 'User', text: req.body.text }, history: { action: 'New comment added' } } },
    { new: true }
  );
  res.json(task);
});

module.exports = router;
