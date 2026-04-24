import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import ComicReader from './pages/ComicReader';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/read" element={<ComicReader />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
