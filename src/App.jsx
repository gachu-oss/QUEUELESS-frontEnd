import { BrowserRouter, Routes, Route } from 'react-router-dom';

function HomePlaceholder() {
  return (
    <div className="min-h-screen bg-brand-mint flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-xl shadow text-center">
        <h1 className="text-3xl font-bold text-brand-green">QueueLess</h1>
        <p className="text-brand-charcoal mt-2">Frontend setup is ready.</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePlaceholder />} />
      </Routes>
    </BrowserRouter>
  );
}