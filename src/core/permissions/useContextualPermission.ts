import { useState, useEffect, useCallback } from 'react';
import { permissionManager, PermissionType, PermissionStatus } from './PermissionManager';

export const useContextualPermission = (type: PermissionType) => {
  const [status, setStatus] = useState<PermissionStatus>(() => permissionManager.getStatus(type));
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [featureName, setFeatureName] = useState('');
  const [explanation, setExplanation] = useState('');

  useEffect(() => {
    const unsubscribe = permissionManager.subscribe((perms) => {
      setStatus(perms[type]);
    });
    return unsubscribe;
  }, [type]);

  /**
   * Safe execute wrapper: checks permission first.
   * If already granted, runs action immediately.
   * If not, opens contextual educational prompt before requesting.
   */
  const requestAccess = useCallback(
    async (
      feature: string,
      reason: string,
      onGranted?: () => void,
      onDenied?: () => void
    ) => {
      const current = permissionManager.getStatus(type);

      if (current === 'granted') {
        onGranted?.();
        return;
      }

      setFeatureName(feature);
      setExplanation(reason);
      setIsPromptOpen(true);
    },
    [type]
  );

  const confirmAndRequest = useCallback(async () => {
    setIsPromptOpen(false);
    const newStatus = await permissionManager.requestPermission(type);
    return newStatus;
  }, [type]);

  const dismissPrompt = useCallback(() => {
    setIsPromptOpen(false);
  }, []);

  return {
    status,
    isPromptOpen,
    featureName,
    explanation,
    requestAccess,
    confirmAndRequest,
    dismissPrompt,
    resetPermission: () => permissionManager.resetPermission(type),
  };
};
