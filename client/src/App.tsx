import { Routes, Route } from 'react-router-dom';
import { MapView } from './components/MapView';
import { SearchView } from './components/SearchView';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { RoadDetails } from './components/RoadDetails';
import { ContractorProfile } from './components/ContractorProfile';
import { Analytics } from './components/Analytics';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './contexts/AuthContext';
import { ErrorProvider, ErrorBoundary, ErrorDisplay } from './contexts/ErrorContext';

function App() {
    return (
        <ErrorBoundary>
            <ErrorProvider>
                <AuthProvider>
                    <div className="min-h-screen bg-gray-50">
                        <Navbar />
                        <ErrorDisplay />
                        <Routes>
                            <Route path="/" element={<MapView />} />
                            <Route path="/search" element={<SearchView />} />
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/login" element={<Login />} />
                            <Route path="/register" element={<Register />} />
                            <Route path="/road/:roadId" element={<RoadDetails />} />
                            <Route path="/contractor/:contractorId" element={<ContractorProfile />} />
                            <Route path="/analytics" element={<Analytics />} />
                        </Routes>
                    </div>
                </AuthProvider>
            </ErrorProvider>
        </ErrorBoundary>
    );
}

export default App;
