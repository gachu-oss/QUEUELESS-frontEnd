import '@testing-library/jest-dom';
// Tests never call a real server: answer API requests from an in-memory fake backend
import { installFakeApi } from './fakeApi';

installFakeApi();
