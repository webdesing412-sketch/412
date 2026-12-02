import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_EMPRESA_CONFIG } from '../../data/colombia';
import { isFirebaseConfigured } from '../../services/firebase';
import { subscribeToEmpresaConfig } from '../../services/realestateService';
import type { EmpresaConfig } from '../../types/domain';

interface ConfigContextValue {
  config: EmpresaConfig;
  isLoaded: boolean;
}

const ConfigContext = createContext<ConfigContextValue | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<EmpresaConfig>(DEFAULT_EMPRESA_CONFIG);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setIsLoaded(true);
      return;
    }
    const unsub = subscribeToEmpresaConfig((loaded) => {
      setConfig(loaded);
      setIsLoaded(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--brand-primary',
      config.colorPrimario || '#1B4332',
    );
    document.documentElement.style.setProperty(
      '--brand-secondary',
      config.colorSecundario || '#9A3412',
    );
  }, [config.colorPrimario, config.colorSecundario]);

  const value = useMemo(
    () => ({ config, isLoaded }),
    [config, isLoaded],
  );

  return (
    <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
  );
}

export function useEmpresaConfig(): ConfigContextValue {
  const ctx = useContext(ConfigContext);
  if (!ctx) {
    throw new Error('useEmpresaConfig debe usarse dentro de ConfigProvider.');
  }
  return ctx;
}
