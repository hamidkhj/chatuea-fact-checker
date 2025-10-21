import React, { useState } from 'react';

const SearchableDropdown = ({ options, onSelect }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const filteredOptions = options.filter(option =>
    option.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        placeholder="Search for a person..."
        className="w-full p-2 border rounded"
      />
      {isOpen && (
        <ul className="absolute z-10 w-full bg-white border rounded mt-1 max-h-60 overflow-y-auto">
          {filteredOptions.map((option) => (
            <li
              key={option.url}
              onClick={() => {
                setQuery(option.name);
                onSelect(option);
                setIsOpen(false);
              }}
              className="p-2 hover:bg-gray-200 cursor-pointer"
            >
              {option.name} - {option.chateau_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SearchableDropdown;