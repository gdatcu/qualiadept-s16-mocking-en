// The data and addresses used for mocking in Session 16.

// The shape of a task at jsonplaceholder (the same one we mock)
export type TaskApi = {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
};

// Glob patterns. Careful: "?" in a glob is the question mark itself.
export const LIST = '**/todos?_limit=5'; // GET – the initial list
export const TODOS = '**/todos'; // POST – a new task
export const TODO_ID = '**/todos/*'; // DELETE – /todos/<id>

// The three tasks of the M16 homework, with English titles
export const MOCK_TASKS: TaskApi[] = [
  { userId: 1, id: 1, title: 'Mocked task: login check', completed: false },
  { userId: 1, id: 2, title: 'Mocked task: bug report', completed: false },
  { userId: 1, id: 3, title: 'Mocked task: regression run', completed: false },
];

// The exact texts the app shows when the network or the server fails
export const MESSAGES = {
  listError: 'Eroare la aducerea datelor!',
  saveError: 'Eroare la salvarea pe rețea!',
  deleteError: 'Eroare de rețea la ștergere!',
};

// A new task, with the server's shape
export const taskApi = (id: number, title: string): TaskApi => ({
  userId: 1,
  id,
  title,
  completed: false,
});
