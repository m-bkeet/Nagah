import React from 'react';
import { DevicesControlView } from '../devices/DevicesControlView';
import { BranchId } from '../../types/identity';

interface CommandCenterViewProps {
  currentBranchId?: BranchId;
  onSelectBranch?: (branchId: BranchId) => void;
  onNavigateToLiveStudio?: () => void;
}

export const CommandCenterView: React.FC<CommandCenterViewProps> = ({
  currentBranchId = 'BRANCH_NAGAH',
}) => {
  return <DevicesControlView initialBranch={currentBranchId} />;
};
