import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const AddressContext = createContext(null);

export const AddressProvider = ({ children }) => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);

  // Load addresses from localStorage per user
  useEffect(() => {
    if (user?.id) {
      const saved = localStorage.getItem(`addresses_${user.id}`);
      setAddresses(saved ? JSON.parse(saved) : []);
    } else {
      setAddresses([]);
    }
  }, [user?.id]);

  const saveToStorage = (list) => {
    if (user?.id) {
      localStorage.setItem(`addresses_${user.id}`, JSON.stringify(list));
    }
  };

  const addAddress = (address) => {
    const newAddr = {
      id: Date.now().toString(),
      label: address.label || 'Home',
      flatNo: address.flatNo || '',
      street: address.street || '',
      landmark: address.landmark || '',
      city: address.city || '',
      pincode: address.pincode || '',
      isDefault: addresses.length === 0, // first address is default
    };
    const updated = [...addresses, newAddr];
    setAddresses(updated);
    saveToStorage(updated);
    return newAddr;
  };

  const updateAddress = (id, data) => {
    const updated = addresses.map(a => a.id === id ? { ...a, ...data } : a);
    setAddresses(updated);
    saveToStorage(updated);
  };

  const deleteAddress = (id) => {
    const updated = addresses.filter(a => a.id !== id);
    // If deleted was default, make first one default
    if (updated.length > 0 && !updated.find(a => a.isDefault)) {
      updated[0].isDefault = true;
    }
    setAddresses(updated);
    saveToStorage(updated);
  };

  const setDefault = (id) => {
    const updated = addresses.map(a => ({ ...a, isDefault: a.id === id }));
    setAddresses(updated);
    saveToStorage(updated);
  };

  const getDefaultAddress = () => addresses.find(a => a.isDefault) || addresses[0] || null;

  const formatAddress = (addr) => {
    if (!addr) return '';
    return [addr.flatNo, addr.street, addr.landmark, addr.city, addr.pincode]
      .filter(Boolean).join(', ');
  };

  return (
    <AddressContext.Provider value={{
      addresses,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefault,
      getDefaultAddress,
      formatAddress,
    }}>
      {children}
    </AddressContext.Provider>
  );
};

export const useAddress = () => {
  const ctx = useContext(AddressContext);
  if (!ctx) throw new Error('useAddress must be used within AddressProvider');
  return ctx;
};

