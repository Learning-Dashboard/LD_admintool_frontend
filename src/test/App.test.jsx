import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
import React from 'react';
import { getCurrentUser, login, logout } from '../services/AuthService';

const { responseInterceptor } = vi.hoisted(() => ({ responseInterceptor: { rejected: null } }));

vi.mock('axios', () => ({
    default: {
        interceptors: {
            response: {
                use: vi.fn((onFulfilled, onRejected) => {
                    responseInterceptor.rejected = onRejected;
                    return 1;
                }),
                eject: vi.fn(),
            },
        },
    },
}));

vi.mock('../services/AuthService', async (importOriginal) => ({
    ...(await importOriginal()),
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
}));

// Mock de AdminDashboard para aislar App
vi.mock('../views/AdminDashboard', () => ({
    default: ({ onLogout }) => (
        <div data-testid="admin-dashboard">
            Admin Dashboard Mock
            <button onClick={onLogout}>Logout</button>
        </div>
    )
}));

const signIn = (username, password) => {
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: username } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
};

describe('App', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getCurrentUser.mockResolvedValue(null);
        logout.mockResolvedValue();
    });

    it('debe mostrar el login sin credenciales por defecto si no hay sesión', async () => {
        render(<App />);

        expect(await screen.findByRole('heading', { name: 'Admin Tool Login' })).toBeInTheDocument();
        expect(screen.queryByText(/admin\/admin/)).not.toBeInTheDocument();
        expect(screen.queryByTestId('admin-dashboard')).not.toBeInTheDocument();
    });

    it('debe renderizar el AdminDashboard tras autenticar con el login del LD', async () => {
        login.mockResolvedValue({ user: { username: 'alice' } });
        render(<App />);
        await screen.findByRole('heading', { name: 'Admin Tool Login' });

        signIn('alice', 'secret');

        expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();
        expect(login).toHaveBeenCalledWith('alice', 'secret');
    });

    it('debe mostrar el error del backend si el login falla', async () => {
        login.mockResolvedValue({ error: 'Only Learning Dashboard administrators can access the Admin Tool' });
        render(<App />);
        await screen.findByRole('heading', { name: 'Admin Tool Login' });

        signIn('bob', 'secret');

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Only Learning Dashboard administrators can access the Admin Tool'
        );
        expect(screen.queryByTestId('admin-dashboard')).not.toBeInTheDocument();
    });

    it('debe recuperar una sesión abierta al recargar', async () => {
        getCurrentUser.mockResolvedValue({ username: 'alice' });
        render(<App />);

        expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();
    });

    it('debe cerrar la sesión en el backend al hacer logout', async () => {
        getCurrentUser.mockResolvedValue({ username: 'alice' });
        render(<App />);
        await screen.findByTestId('admin-dashboard');

        fireEvent.click(screen.getByRole('button', { name: 'Logout' }));

        expect(await screen.findByRole('heading', { name: 'Admin Tool Login' })).toBeInTheDocument();
        expect(logout).toHaveBeenCalled();
    });

    it('debe volver al login si la sesión caduca (401)', async () => {
        getCurrentUser.mockResolvedValue({ username: 'alice' });
        render(<App />);
        await screen.findByTestId('admin-dashboard');

        const expired = { response: { status: 401 }, config: { url: '/api/wizard/status' } };
        await act(async () => {
            await expect(responseInterceptor.rejected(expired)).rejects.toBe(expired);
        });

        expect(screen.getByRole('heading', { name: 'Admin Tool Login' })).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Your session has expired');
    });

    it('no debe tratar un 401 del login como sesión caducada', async () => {
        render(<App />);
        await screen.findByRole('heading', { name: 'Admin Tool Login' });

        const failedLogin = { response: { status: 401 }, config: { url: '/api/auth/login' } };
        await act(async () => {
            await expect(responseInterceptor.rejected(failedLogin)).rejects.toBe(failedLogin);
        });

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
