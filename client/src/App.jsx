import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './routes/HomePage';
import RoomPage from './routes/RoomPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing Home Terminal */}
        <Route path="/" element={<HomePage />} />
        
        {/* Dynamic Room Sync Route */}
        <Route path="/:roomId" element={<RoomPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
