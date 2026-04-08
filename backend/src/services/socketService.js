import { Server } from 'socket.io';
import { logger } from './loggerService.js';

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*', // For development purposes. Restrict in production.
      methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id}`);

    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

export const emitEvent = (event, data) => {
  try {
    const ioInstance = getIO();
    ioInstance.emit(event, data);
    logger.info(`Emitted socket event: ${event}`);
  } catch (err) {
    logger.error('Failed to emit socket event', err);
  }
};
