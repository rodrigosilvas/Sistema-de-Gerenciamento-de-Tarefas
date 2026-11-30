'use strict';

async function fetchExampleTasks() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/users/1/todos', {
      signal: controller.signal
    });
    if (!response.ok) throw new Error('Falha na API');
    const items = await response.json();
    const examples = items.filter(item =>
      Number.isInteger(item.id) && typeof item.title === 'string' && typeof item.completed === 'boolean'
    ).slice(0, 5);
    if (!examples.length) throw new Error('Resposta sem exemplos válidos');

    return examples.map(item => ({
      id: `example-${item.id}`,
      title: item.title.slice(0, 100),
      description: 'Tarefa de exemplo da JSONPlaceholder.',
      category: 'Exemplos',
      priority: 'normal',
      due: '',
      completed: item.completed
    }));
  } finally {
    clearTimeout(timeout);
  }
}
