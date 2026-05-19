import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';

import AuditLogsPage from '../AuditLogsPage';
import { store } from '../../../store/store';

import * as auditService from '../../../services/audit.service';

const mockedGetAuditLogs = vi.spyOn(auditService, 'getAuditLogs');

const renderWithProviders = (ui: React.ReactElement) =>
  render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>
  );

describe('AuditLogsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza estado loading', () => {
    mockedGetAuditLogs.mockImplementation(
      () =>
        new Promise(() => {
        })
    );

    renderWithProviders(<AuditLogsPage />);

    expect(
      screen.getByText(/cargando registros/i)
    ).toBeTruthy();
  });

  it('renderiza logs obtenidos del servicio', async () => {
    mockedGetAuditLogs.mockResolvedValue({
      data: [
        {
          id: '1',
          action: 'USER_CREATED',
          userId: 'admin-1',
          entity: 'USER',
          entityId: '10',
          createdAt: '2026-05-14',
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });

    renderWithProviders(<AuditLogsPage />);

    await waitFor(() => {
      expect(screen.getAllByText('USER_CREATED').length).toBeGreaterThan(0);
      expect(screen.getAllByText('admin-1').length).toBeGreaterThan(0);
    });
  });

  it('renderiza columnas esperadas', async () => {
  mockedGetAuditLogs.mockResolvedValue({
    data: [
      {
        id: '1',
        action: 'USER_CREATED',
        userId: 'admin-1',
        entity: 'USER',
        entityId: '10',
        createdAt: '2026-05-14',
      },
    ],
    total: 1,
    page: 1,
    limit: 20,
  });

  renderWithProviders(<AuditLogsPage />);

  await waitFor(() => {
    expect(
      screen.getByRole('columnheader', { name: /acción/i })
    ).toBeTruthy();

    expect(
      screen.getByRole('columnheader', { name: /usuario/i })
    ).toBeTruthy();

    expect(
      screen.getByRole('columnheader', { name: /entidad/i })
    ).toBeTruthy();
  });
});

  it('renderiza estado vacío', async () => {
    mockedGetAuditLogs.mockResolvedValue({ data: [], total: 0, page: 1, limit: 20 });

    renderWithProviders(<AuditLogsPage />);

    await waitFor(() => {
      expect(
        screen.getAllByText(/no se encontraron logs/i).length
      ).toBeGreaterThan(0);
    });
  });

  it('renderiza estado de error', async () => {
    mockedGetAuditLogs.mockRejectedValue(
      new Error(
        'No se pudieron obtener los logs de auditoría'
      )
    );

    renderWithProviders(<AuditLogsPage />);

    await waitFor(() => {
      expect(mockedGetAuditLogs).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getAllByText(/no se pudieron obtener/i).length).toBeGreaterThan(0);
    });
  });
});