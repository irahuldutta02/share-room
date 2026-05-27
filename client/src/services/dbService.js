const STORAGE_PREFIX = 'code_share_room:';

export const dbService = {
  /**
   * Retrieves all items (files/folders) for a given room.
   */
  getRoomItems(roomId) {
    try {
      const data = localStorage.getItem(`${STORAGE_PREFIX}${roomId}`);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error reading from localStorage', e);
      return [];
    }
  },

  /**
   * Saves items for a given room.
   */
  saveRoomItems(roomId, items) {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${roomId}`, JSON.stringify(items));
    } catch (e) {
      console.error('Error saving to localStorage', e);
    }
  },

  /**
   * Adds a single item to the room list.
   */
  addItem(roomId, item) {
    const items = this.getRoomItems(roomId);
    items.push(item);
    this.saveRoomItems(roomId, items);
    return items;
  },

  /**
   * Updates an item's details (e.g. rename, parent folder change).
   */
  updateItem(roomId, itemId, updates) {
    const items = this.getRoomItems(roomId);
    const index = items.findIndex(item => item.id === itemId);
    if (index !== -1) {
      items[index] = {
        ...items[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      this.saveRoomItems(roomId, items);
    }
    return items;
  },

  /**
   * Deletes an item. If the item is a folder, recursively deletes all children items.
   */
  deleteItem(roomId, itemId) {
    const items = this.getRoomItems(roomId);
    const itemToDelete = items.find(item => item.id === itemId);
    if (!itemToDelete) return items;

    const idsToDelete = new Set([itemId]);

    if (itemToDelete.type === 'folder') {
      // Find all nested files/folders recursively
      let searchActive = true;
      while (searchActive) {
        const initialSize = idsToDelete.size;
        items.forEach(item => {
          if (item.parentId && idsToDelete.has(item.parentId)) {
            idsToDelete.add(item.id);
          }
        });
        if (idsToDelete.size === initialSize) {
          searchActive = false; // No new children found in this pass
        }
      }
    }

    const remainingItems = items.filter(item => !idsToDelete.has(item.id));
    this.saveRoomItems(roomId, remainingItems);
    return remainingItems;
  },

  /**
   * Clears all room files/folders from storage.
   */
  clearRoom(roomId) {
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${roomId}`);
    } catch (e) {
      console.error('Error clearing localStorage room', e);
    }
  }
};
