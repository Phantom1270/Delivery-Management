import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    // Map business events to toast notifications explicitly
    newSocket.on('order_created', (data) => {
      toast.info(`📦 Order #${data.order_id} created successfully!`);
    });
    
    newSocket.on('shipment_created', (data) => {
      toast.info(`🚚 Shipment #${data.shipment_id} created (Status: ${data.status})`);
    });
    
    newSocket.on('shipment_updated', (data) => {
      toast.success(`✅ Shipment #${data.shipment_id} status updated to ${data.status}`);
    });
    
    newSocket.on('inventory_updated', (data) => {
      toast.warning(`📉 Inventory updated for Product #${data.product_id}. New stock: ${data.stock_quantity}`);
    });

    return () => {
      newSocket.off('order_created');
      newSocket.off('shipment_created');
      newSocket.off('shipment_updated');
      newSocket.off('inventory_updated');
      newSocket.close();
    };
  }, []);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};
