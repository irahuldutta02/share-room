import React from 'react';
import FileCard from './FileCard';

export default function FileGrid({ 
  items, 
  onRename, 
  onDelete, 
  onDownload,
  onEdit,
  typingUsers = {}
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <FileCard
          key={item.id}
          item={item}
          onRename={onRename}
          onDelete={onDelete}
          onDownload={onDownload}
          onEdit={onEdit}
          typingUser={typingUsers[item.id]}
        />
      ))}
    </div>
  );
}
