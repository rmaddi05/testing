import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

//const socket = io('https://laughing-lamp-wr57g5r5rj7r2gwrq-3001.app.github.dev');
const socket = io('https://testing-collab-board-server.onrender.com')
const COLUMNS = ['To Do', 'In Progress', 'In Review', 'Done'];

const COLUMN_STYLES = {
  'To Do':       'bg-slate-100 border-slate-200',
  'In Progress': 'bg-amber-50  border-amber-200',
  'Done':        'bg-green-50  border-green-200',
};

const COLUMN_BADGE = {
  'To Do':       'bg-slate-200 text-slate-700',
  'In Progress': 'bg-amber-200 text-amber-800',
  'Done':        'bg-green-200 text-green-800',
};

export default function App() {
  const [board, setBoard]           = useState({ columns: [], cards: [] });
  const [onlineCount, setOnline]    = useState(0);
  const [connected, setConnected]   = useState(false);
  const [dragging, setDragging]     = useState(null); // card being dragged
  const [newTitle, setNewTitle]     = useState('');
  const [addingTo, setAddingTo]     = useState(null); // which column is open

  useEffect(() => {
    socket.on('connect',       ()           => setConnected(true));
    socket.on('disconnect',    ()           => setConnected(false));
    socket.on('init',          ({ board, onlineCount }) => {
      setBoard(board);
      setOnline(onlineCount);
    });
    socket.on('board:updated', ({ board })  => setBoard(board));
    socket.on('online-update', ({ onlineCount }) => setOnline(onlineCount));

    return () => socket.removeAllListeners();
  }, []);

  // --- Drag and drop handlers ---
  const onDragStart = (card) => setDragging(card);

  const onDropColumn = (column) => {
    if (!dragging || dragging.column === column) return;
    socket.emit('card:move', { cardId: dragging.id, toColumn: column });
    setDragging(null);
  };

  // --- Add card ---
  const handleAdd = (column) => {
    if (!newTitle.trim()) return;
    socket.emit('card:add', { title: newTitle.trim(), column });
    setNewTitle('');
    setAddingTo(null);
  };

  // --- Delete card ---
  const handleDelete = (cardId) => {
    socket.emit('card:delete', { cardId });
  };

  const cardsFor = (column) => board.cards.filter(c => c.column === column);

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">K</span>
          </div>
          <h1 className="text-lg font-semibold text-gray-800">Collab Board</h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Online users */}
          <div className="flex items-center gap-2">
            {Array.from({ length: onlineCount }).map((_, i) => (
              <div key={i}
                className="w-7 h-7 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-white text-xs font-medium shadow-sm">
                {i + 1}
              </div>
            ))}
            <span className="text-sm text-gray-400">{onlineCount} online</span>
          </div>

          {/* Connection dot */}
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-400'}`} />
            <span className="text-xs text-gray-400">{connected ? 'Live' : 'Offline'}</span>
          </div>
        </div>
      </header>

      {/* Board */}
      <main className="p-6">
        <div className="flex gap-5 items-start">
          {COLUMNS.map(column => (
            <div
              key={column}
              className={`w-72 rounded-2xl border p-4 ${COLUMN_STYLES[column]}`}
              onDragOver={e => e.preventDefault()}
              onDrop={() => onDropColumn(column)}
            >
              {/* Column header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${COLUMN_BADGE[column]}`}>
                    {column}
                  </span>
                  <span className="text-xs text-gray-400 font-medium">
                    {cardsFor(column).length}
                  </span>
                </div>
                <button
                  onClick={() => { setAddingTo(column); setNewTitle(''); }}
                  className="w-6 h-6 rounded-md bg-white border border-gray-200 text-gray-400 hover:text-gray-600 hover:border-gray-300 flex items-center justify-center text-lg leading-none transition-colors"
                >
                  +
                </button>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-2 min-h-16">
                {cardsFor(column).map(card => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={() => onDragStart(card)}
                    className="bg-white rounded-xl px-4 py-3 border border-gray-200 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-gray-700 font-medium leading-snug">{card.title}</p>
                      <button
                        onClick={() => handleDelete(card.id)}
                        className="text-gray-200 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 text-lg leading-none flex-shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add card input */}
              {addingTo === column ? (
                <div className="mt-2">
                  <input
                    autoFocus
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleAdd(column);
                      if (e.key === 'Escape') setAddingTo(null);
                    }}
                    placeholder="Card title..."
                    className="w-full text-sm px-3 py-2 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => handleAdd(column)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-1.5 rounded-lg transition-colors"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => setAddingTo(null)}
                      className="px-3 bg-white border border-gray-200 text-gray-500 text-sm rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}

            </div>
          ))}
        </div>
      </main>
    </div>
  );
}