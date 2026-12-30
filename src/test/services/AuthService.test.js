import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as AuthService from '../../services/AuthService';
import axios from 'axios';

vi.mock('axios');

describe('AuthService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getCurrentUser', () => {
        it('debe devolver el usuario de la sesión', async () => {
            axios.get.mockResolvedValue({ data: { username: 'alice' } });

            const result = await AuthService.getCurrentUser();

            expect(axios.get).toHaveBeenCalledWith('/api/auth/me');
            expect(result).toEqual({ username: 'alice' });
        });

        it('debe devolver null si no hay sesión', async () => {
            axios.get.mockRejectedValue({ response: { status: 401 } });

            expect(await AuthService.getCurrentUser()).toBeNull();
        });
    });

    describe('login', () => {
        it('debe enviar las credenciales y devolver el usuario', async () => {
            axios.post.mockResolvedValue({ data: { username: 'alice' } });

            const result = await AuthService.login('alice', 'secret');

            expect(axios.post).toHaveBeenCalledWith('/api/auth/login', { username: 'alice', password: 'secret' });
            expect(result).toEqual({ user: { username: 'alice' } });
        });

        it('debe indicar credenciales inválidas con un 401', async () => {
            axios.post.mockRejectedValue({ response: { status: 401 } });

            expect(await AuthService.login('alice', 'wrong'))
                .toEqual({ error: 'Invalid username or password' });
        });

        it('debe indicar que el usuario no es admin con un 403', async () => {
            axios.post.mockRejectedValue({ response: { status: 403 } });

            expect(await AuthService.login('bob', 'secret'))
                .toEqual({ error: 'Only Learning Dashboard administrators can access the Admin Tool' });
        });

        it('debe usar el mensaje del backend para otros errores', async () => {
            axios.post.mockRejectedValue({ response: { status: 503, data: { error: 'LD down' } } });

            expect(await AuthService.login('alice', 'secret')).toEqual({ error: 'LD down' });
        });

        it('debe dar un mensaje genérico si no hay respuesta', async () => {
            axios.post.mockRejectedValue(new Error('Network Error'));

            expect(await AuthService.login('alice', 'secret'))
                .toEqual({ error: 'Could not sign in. Please try again later.' });
        });
    });

    describe('logout', () => {
        it('debe cerrar la sesión en el backend', async () => {
            axios.post.mockResolvedValue({});

            await AuthService.logout();

            expect(axios.post).toHaveBeenCalledWith('/api/auth/logout');
        });

        it('no debe fallar si el backend no responde', async () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            axios.post.mockRejectedValue(new Error('Network Error'));

            await expect(AuthService.logout()).resolves.toBeUndefined();
            expect(consoleSpy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });
    });

    describe('isAuthRequest', () => {
        it('debe reconocer las peticiones de login', () => {
            expect(AuthService.isAuthRequest({ url: '/api/auth/login' })).toBe(true);
            expect(AuthService.isAuthRequest({ url: '/admin-tool/api/auth/login' })).toBe(true);
            expect(AuthService.isAuthRequest({ url: '/api/wizard/status' })).toBe(false);
            expect(AuthService.isAuthRequest(undefined)).toBe(false);
        });
    });
});
