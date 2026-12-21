const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
  status: { type: String, enum: ['To Do', 'In Progress', 'In Review', 'Completed'], default: 'To Do' },
  dueDate: { type: Date },
  project: { type: String, default: '' },
  assignedTo: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  subtasks: [{ title: String, done: { type: Boolean, default: false } }],
  comments: [{ author: String, text: String, createdAt: { type: Date, default: Date.now } }],
  attachments: [{ name: String, dataUrl: String, createdAt: { type: Date, default: Date.now } }],
  history: [{ action: String, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true });
module.exports = mongoose.model('Task', taskSchema);
