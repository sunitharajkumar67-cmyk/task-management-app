# Task Management Application

A full-stack web-based Task Management platform built with the MERN stack (MongoDB, Express.js, React, Node.js).

## Features Implemented
- **Authentication & Roles:** User registration, login, logout (JWT + bcrypt) with Admin, Manager, and Member roles
- **User Profile Management:** Update full name and profile picture
- **Dashboard Summary:** Live counters for Total, Completed, Pending, and clickable Overdue tasks
- **Task Management:** Create, edit, delete, and assign tasks to team members
- **Projects:** Create and manage projects and organize tasks under projects
- **Priority & Status Tracking:** Low, Medium, High, Urgent priorities and To Do, In Progress, In Review, Completed statuses
- **Kanban Board:** Drag-and-drop columns with live backend updates
- **Calendar View:** Monthly calendar displaying tasks by due date
- **Subtasks & Checklists:** Add and toggle task subtasks
- **Comments & Activity History:** Team discussions and automatic task update logs
- **Notifications & Reminders:** Alerts for overdue and due-today tasks
- **Search & Filters:** Filter by title, status, priority, project, and assigned member
- **Reports & Analytics:** Task completion rate, status/priority counts, and team productivity
- **Admin Panel:** Manage users, update roles, and view overall stats
- **Responsive Design:** Works across desktop, tablet, and mobile devices

## Tech Stack
- **Frontend:** React (Vite), Axios
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MongoDB Atlas (Mongoose)

## How to Run Locally

### Backend
```bash
cd backend
npm install
# Create .env with PORT=5000, MONGO_URI, JWT_SECRET
node server.js
```

**Live Demo:** [https://task-management-app-l6rz.vercel.app](https://task-management-app-l6rz.vercel.app)
