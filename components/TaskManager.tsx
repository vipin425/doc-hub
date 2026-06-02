
import React, { useState, useEffect } from 'react';
import { Task, User } from '../types';
import * as StorageService from '../services/storageService';
import { CheckSquare, Square, Plus, Trash2, Calendar, User as UserIcon, X, Clock } from 'lucide-react';

interface Props {
  currentUser: User | null;
}

export const TaskManager: React.FC<Props> = ({ currentUser }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'my'>('all');

  // Form
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    const data = await StorageService.getTasks();
    setTasks(data.reverse());
    setUsers(StorageService.getUsers());
  };

  const handleAddTask = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!title || !currentUser) return;

      const assignee = users.find(u => u.id === assignedTo);

      const newTask: Task = {
          id: crypto.randomUUID(),
          title,
          description: desc,
          assignedTo: assignedTo || currentUser.id,
          assignedToName: assignee ? assignee.name : currentUser.name,
          createdBy: currentUser.id,
          createdByName: currentUser.name,
          status: 'pending',
          priority,
          dueDate,
          createdAt: new Date().toISOString()
      };

      await StorageService.addTask(newTask);
      refreshData();
      setIsModalOpen(false);
      // Reset
      setTitle('');
      setDesc('');
      setAssignedTo('');
      setDueDate('');
      setPriority('medium');
  };

  const toggleStatus = async (task: Task) => {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await StorageService.updateTask({ ...task, status: newStatus });
      refreshData();
  };

  const handleDelete = async (id: string) => {
      if (confirm("Delete this task?")) {
          await StorageService.deleteTask(id);
          refreshData();
      }
  };

  const filteredTasks = tasks.filter(t => {
      if (filter === 'my' && currentUser) {
          return t.assignedTo === currentUser.id;
      }
      return true;
  });

  return (
    <div className="space-y-6">
        <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Staff Tasks</h2>
            <p className="text-sm text-gray-500">Assign and track shop operations.</p>
        </div>
        <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-gray-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-black transition-colors"
        >
            <Plus size={18} /> New Task
        </button>
      </div>

      <div className="flex gap-2 bg-white p-1 rounded-xl w-fit border border-gray-200">
          <button onClick={() => setFilter('all')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${filter === 'all' ? 'bg-gray-100 text-gray-900' : 'text-gray-500'}`}>All Tasks</button>
          <button onClick={() => setFilter('my')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${filter === 'my' ? 'bg-gray-100 text-gray-900' : 'text-gray-500'}`}>My Tasks</button>
      </div>

      <div className="space-y-3">
          {filteredTasks.length === 0 ? (
              <div className="text-center py-10 text-gray-400 bg-white rounded-2xl border border-gray-100">
                  <CheckSquare size={48} className="mx-auto mb-2 opacity-20"/>
                  <p>No tasks found.</p>
              </div>
          ) : (
              filteredTasks.map(task => (
                  <div key={task.id} className={`bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-start gap-4 transition-all ${task.status === 'completed' ? 'opacity-60 bg-gray-50' : ''}`}>
                      <button onClick={() => toggleStatus(task)} className={`mt-1 ${task.status === 'completed' ? 'text-green-500' : 'text-gray-300 hover:text-green-500'}`}>
                          {task.status === 'completed' ? <CheckSquare size={24} /> : <Square size={24} />}
                      </button>
                      <div className="flex-1">
                          <div className="flex justify-between items-start">
                              <h3 className={`font-bold text-gray-800 ${task.status === 'completed' ? 'line-through decoration-gray-400' : ''}`}>{task.title}</h3>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold ${
                                  task.priority === 'high' ? 'bg-red-100 text-red-600' : 
                                  task.priority === 'medium' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
                              }`}>
                                  {task.priority}
                              </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                          <div className="flex gap-4 mt-3 text-xs text-gray-500">
                              <span className="flex items-center gap-1"><UserIcon size={12}/> {task.assignedToName}</span>
                              {task.dueDate && <span className="flex items-center gap-1"><Calendar size={12}/> Due: {task.dueDate}</span>}
                              <span className="flex items-center gap-1"><Clock size={12}/> {new Date(task.createdAt).toLocaleDateString()}</span>
                          </div>
                      </div>
                      <button onClick={() => handleDelete(task.id)} className="text-gray-300 hover:text-red-500 p-2">
                          <Trash2 size={16} />
                      </button>
                  </div>
              ))
          )}
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl w-full max-w-md p-6 relative">
                  <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24}/></button>
                  <h3 className="text-xl font-bold mb-4">Create New Task</h3>
                  <form onSubmit={handleAddTask} className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium mb-1">Task Title</label>
                          <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full p-2 border rounded-lg outline-none" placeholder="e.g. Restock Shelf A" />
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Description</label>
                          <textarea value={desc} onChange={e => setDesc(e.target.value)} className="w-full p-2 border rounded-lg outline-none h-20 resize-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium mb-1">Assign To</label>
                            <select value={assignedTo} onChange={e => setAssignedTo(e.target.value)} className="w-full p-2 border rounded-lg outline-none bg-white">
                                <option value="">Me ({currentUser?.name})</option>
                                {users.map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                          </div>
                          <div>
                              <label className="block text-sm font-medium mb-1">Priority</label>
                              <select value={priority} onChange={e => setPriority(e.target.value as any)} className="w-full p-2 border rounded-lg outline-none bg-white">
                                  <option value="low">Low</option>
                                  <option value="medium">Medium</option>
                                  <option value="high">High</option>
                              </select>
                          </div>
                      </div>
                      <div>
                          <label className="block text-sm font-medium mb-1">Due Date</label>
                          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full p-2 border rounded-lg outline-none" />
                      </div>
                      <button type="submit" className="w-full bg-gray-900 text-white py-3 rounded-xl font-semibold mt-2 hover:bg-black">Assign Task</button>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};
