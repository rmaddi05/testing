const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
// const io = new Server(server, {
//   cors: { origin: '*' }
// });

const io = new Server(server, {
  cors: { 
    origin: '*',
    methods: ['GET', 'POST']
  },
  transports: ['websocket', 'polling']
});

// Our board data — 3 columns, few starter cards
let board = {
  columns: ['To Do', 'In Progress', 'In Review', 'Done'],
  cards: [
    { id: '1', title: 'Design the UI',      column: 'To Do'       },
    { id: '2', title: 'Set up Socket.io',   column: 'In Progress' },
    { id: '3', title: 'Reviewing the set up', column: 'In Review' },
    { id: '4', title: 'Create GitHub repo', column: 'Done'        },
  ]
};

let onlineCount = 0;

io.on('connection', (socket) => {
  onlineCount++;
  console.log(`User connected. Online: ${onlineCount}`);

  // Send the current board to whoever just joined
  socket.emit('init', { board, onlineCount });

  // Tell everyone else someone joined
  socket.broadcast.emit('online-update', { onlineCount });

  // Someone moved a card to a different column
  socket.on('card:move', ({ cardId, toColumn }) => {
    const card = board.cards.find(c => c.id === cardId);
    if (card) {
      card.column = toColumn;
      // Broadcast the updated board to everyone
      io.emit('board:updated', { board });
    }
  });

  // Someone added a new card
  socket.on('card:add', ({ title, column }) => {
    const newCard = {
      id: Date.now().toString(),
      title,
      column
    };
    board.cards.push(newCard);
    io.emit('board:updated', { board });
  });

  // Someone deleted a card
  socket.on('card:delete', ({ cardId }) => {
    board.cards = board.cards.filter(c => c.id !== cardId);
    io.emit('board:updated', { board });
  });

  socket.on('disconnect', () => {
    onlineCount--;
    io.emit('online-update', { onlineCount });
    console.log(`User left. Online: ${onlineCount}`);
  });
});

server.listen(3001, () => {
  console.log('Server running on port 3001');
});