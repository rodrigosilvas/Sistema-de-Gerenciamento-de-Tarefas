'use strict';

const storage = {
  read() {
    const saved = JSON.parse(localStorage.getItem('em-dia-v1') ?? '{}');
    return {
      tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
      theme: saved.theme === 'dark' ? 'dark' : 'light'
    };
  },
  write(state) {
    localStorage.setItem('em-dia-v1', JSON.stringify(state));
  }
};
