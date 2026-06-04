import React from 'react';
import BI from '../../components/BI';
import AddressManager from '../../components/customer/AddressManager';
import { useAddress } from '../../context/AddressContext';

const CustomerAddresses = () => {
  const { addresses, getDefaultAddress, formatAddress } = useAddress();
  const defaultAddr = getDefaultAddress();

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-orange-100 p-2.5 rounded-xl">
          <BI icon="geo-alt-fill" size={24} className="text-orange-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">My Addresses</h2>
          <p className="text-sm text-gray-500">
            {addresses.length > 0
              ? `${addresses.length} saved address${addresses.length > 1 ? 'es' : ''}`
              : 'Save addresses for faster checkout'}
          </p>
        </div>
      </div>

      {/* How it works info */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
        <BI icon="info-circle-fill" size={18} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <p className="font-semibold mb-1">How saved addresses work</p>
          <ul className="space-y-0.5 text-blue-600 text-xs">
            <li>• Save multiple addresses (Home, Work, Other)</li>
            <li>• Your <strong>default address</strong> is auto-filled at checkout</li>
            <li>• You can select any saved address during checkout</li>
            <li>• Mark an address default to prioritize it</li>
          </ul>
        </div>
      </div>

      {/* Default address preview */}
      {defaultAddr && (
        <div className="bg-orange-50 border-2 border-orange-300 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="bg-orange-500 p-2 rounded-lg flex-shrink-0 flex items-center justify-center">
              <BI icon="geo-alt-fill" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-orange-700 uppercase tracking-wide mb-1 flex items-center gap-1">
                <BI icon="star-fill" size={10} /> Default Address — Auto-filled at Checkout
              </p>
              <p className="text-sm font-semibold text-gray-800">{defaultAddr.label}</p>
              <p className="text-sm text-gray-600 mt-0.5">{formatAddress(defaultAddr)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Address Manager */}
      <div className="bg-white rounded-2xl shadow-md p-6">
        <AddressManager />
      </div>
    </div>
  );
};

export default CustomerAddresses;
