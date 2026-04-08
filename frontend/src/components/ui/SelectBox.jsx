import React from 'react';

export const SelectBox = ({ label, value, onChange, options = [], displayKey = 'name', valueKey = 'id', placeholder = "Select an option", required = false, className = '' }) => {
  return (
    <div className={`flex flex-col space-y-1 ${className}`}>
      {label && <label className="text-sm font-medium text-gray-700">{label} {required && <span className="text-red-500">*</span>}</label>}
      <select
        value={value}
        onChange={onChange}
        required={required}
        className="px-3 py-2 border bg-white border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow disabled:bg-gray-100"
      >
        <option value="" disabled>{placeholder}</option>
        {options.map((opt) => (
          <option key={opt[valueKey]} value={opt[valueKey]}>
            {opt[displayKey]}
          </option>
        ))}
      </select>
    </div>
  );
};
