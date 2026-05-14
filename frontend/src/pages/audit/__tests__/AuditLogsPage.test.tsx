import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

import AuditLogsPage from '../AuditLogsPage';

import * as auditService from '../../../services/audit.service';

vi.mock('@/services/audit.service', () => ({
  getAuditLogs: vi.fn(),
}));

const mockedGetAuditLogs = vi.mocked(
  auditService.getAuditLogs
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

    render(<AuditLogsPage />);

    expect(
      screen.getByText(/loading/i)
    ).toBeInTheDocument();
  });

  it('renderiza logs obtenidos del servicio', async () => {
    mockedGetAuditLogs.mockResolvedValue([
      {
        id: '1',
        action: 'USER_CREATED',
        userId: 'admin-1',
        entity: 'USER',
        entityId: '10',
        createdAt: '2026-05-14',
      },
    ]);

    render(<AuditLogsPage />);

    await waitFor(() => {
      expect(
        screen.getByText('USER_CREATED')
      ).toBeInTheDocument();

      expect(
        screen.getByText('admin-1')
      ).toBeInTheDocument();
    });
  });

  it('renderiza columnas esperadas', async () => {
    mockedGetAuditLogs.mockResolvedValue([]);

    render(<AuditLogsPage />);

    expect(
      screen.getByText(/action/i)
    ).toBeInTheDocument();

    expect(
      screen.getByText(/user/i)
    ).toBeInTheDocument();

    expect(
      screen.getByText(/entity/i)
    ).toBeInTheDocument();
  });

  it('renderiza estado vacío', async () => {
    mockedGetAuditLogs.mockResolvedValue([]);

    render(<AuditLogsPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/no logs found/i)
      ).toBeInTheDocument();
    });
  });

  it('renderiza estado de error', async () => {
    mockedGetAuditLogs.mockRejectedValue(
      new Error(
        'No se pudieron obtener los logs de auditoría'
      )
    );

    render(<AuditLogsPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/no se pudieron obtener/i)
      ).toBeInTheDocument();
    });
  });
});