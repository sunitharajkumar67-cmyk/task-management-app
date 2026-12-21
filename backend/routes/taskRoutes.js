const express = require('express');
const Task = require('../models/Task');
const router = express.Router();

router.get('/', async (req, res) => {
  try { res.json(await Task.find().sort({ createdAt: -1 })); }
  catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', async (req, res) => {
  try { res.status(201).json(await Task.create({ ...req.body, history: [{ action: 'Task created' }] })); }
  catch (err) { res.status(400).json({ message: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const action = req.body.status ? `Status set to ${req.body.status}` : 'Task updated';
    res.json(await Task.findByIdAndUpdate(req.params.id, { ...req.body, $push: { history: { action } } }, { new: true }));
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try { await Task.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }
  catch (err) { res.status(400).json({ message: err.message }); }
});

router.post('/:id/subtasks', async (req, res) => {
  res.json(await Task.findByIdAndUpdate(req.params.id, { $push: { subtasks: { title: req.body.title }, history: { action: `Subtask added: ${req.body.title}` } } }, { new: true }));
});

router.patch('/:id/subtasks/:subId', async (req, res) => {
  const task = await Task.findById(req.params.id);
  const sub = task.subtasks.id(req.params.subId);
  if (sub) sub.done = !sub.done;
  await task.save();
  res.json(task);
});

router.post('/:id/comments', async (req, res) => {
  res.json(await Task.findByIdAndUpdate(req.params.id, { $push: { comments: { author: req.body.author || 'User', text: req.body.text }, history: { action: 'New comment added' } } }, { new: true }));
});

router.post('/:id/attachments', async (req, res) => {
  res.json(await Task.findByIdAndUpdate(req.params.id, { $push: { attachments: { name: req.body.name, dataUrl: req.body.dataUrl }, history: { action: `File attached: ${req.body.name}` } } }, { new: true }));
});

router.delete('/:id/attachments/:attId', async (req, res) => {
  res.json(await Task.findByIdAndUpdate(req.params.id, { $pull: { attachments: { _id: req.params.attId } }, $push: { history: { action: 'Attachment removed' } } }, { new: true }));
});

module.exports = router;
