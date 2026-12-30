import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ImportProjectPreview from '../../../../components/Projects/ImportProject/ImportProjectPreview';
import React from 'react';

describe('ImportProjectPreview', () => {
  const mockData = [
    { 
        name: 'Team 1', 
        subject: 'Subject A', 
        identities: { GITHUB: {}, TAIGA: {} },
        students: [{ name: 'S1', identities: { GITHUB: {}, TAIGA: {} } }] 
    },
    { 
        name: 'Team 2', 
        subject: 'Subject A', 
        identities: {},
        students: [] 
    },
    { 
        name: 'Team 3', 
        subject: 'Subject B', 
        identities: {}, 
        students: [] 
    }
  ];

  it('renders nothing if no data', () => {
    const { container } = render(<ImportProjectPreview data={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('groups teams by subject', () => {
    render(<ImportProjectPreview data={mockData} />);
    expect(screen.getByText('Subject A')).toBeInTheDocument();
    expect(screen.getByText('Subject B')).toBeInTheDocument();
    expect(screen.getByText('Team 1')).toBeInTheDocument();
    expect(screen.getByText('Team 3')).toBeInTheDocument();
  });

  it('does not ask for tokens: credentials come from credentials_config.json', () => {
    const { container } = render(<ImportProjectPreview data={mockData} />);

    expect(screen.queryByPlaceholderText(/Token for/)).toBeNull();
    expect(container.querySelector('input')).toBeNull();
    // One hint per subject (Subject A, Subject B)
    expect(screen.getAllByText(/credentials_config\.json/)).toHaveLength(2);
  });

  it('calls onConfirm with the teams unchanged, without tokens', () => {
    const onConfirmMock = vi.fn();
    render(<ImportProjectPreview data={mockData} onConfirm={onConfirmMock} />);

    // The import no longer waits for tokens to be typed
    const confirmBtn = screen.getByRole('button', { name: /Import 3 teams/i });
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);

    expect(onConfirmMock).toHaveBeenCalledTimes(1);
    expect(onConfirmMock).toHaveBeenCalledWith(mockData);
    onConfirmMock.mock.calls[0][0].forEach(team => {
      expect(team).not.toHaveProperty('githubToken');
    });
  });
});
