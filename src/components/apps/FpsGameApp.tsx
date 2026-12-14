import React from 'react';
import { WebGameFrameApp } from './WebGameFrameApp';

export const FPS_GAME_URL = 'https://mznbour.github.io/Play_studio/';

interface FpsGameAppProps {
  windowId?: string;
  isWindowActive?: boolean;
}

export const FpsGameApp: React.FC<FpsGameAppProps> = ({ windowId, isWindowActive }) => {
  return (
    <WebGameFrameApp
      url={FPS_GAME_URL}
      title="FPS ゲーム"
      accentColor="amber"
      loadingText="Loading FPS Game..."
      windowId={windowId}
      isWindowActive={isWindowActive}
    />
  );
};
