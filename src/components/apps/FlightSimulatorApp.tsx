import React from 'react';
import { WebGameFrameApp } from './WebGameFrameApp';

export const SKYFRONT_ZERO_URL = 'https://www.darmabeko.com/games/skyfront-zero/index.html';

interface FlightSimulatorAppProps {
  windowId?: string;
  isWindowActive?: boolean;
  onClose?: () => void;
}

export const FlightSimulatorApp: React.FC<FlightSimulatorAppProps> = ({
  windowId,
  isWindowActive,
}) => {
  return (
    <WebGameFrameApp
      url={SKYFRONT_ZERO_URL}
      title="フライトシミュレーター (Skyfront Zero)"
      accentColor="sky"
      loadingText="Loading Skyfront Zero..."
      windowId={windowId}
      isWindowActive={isWindowActive}
    />
  );
};

export default FlightSimulatorApp;
