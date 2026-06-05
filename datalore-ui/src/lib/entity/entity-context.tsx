import { createContext, ReactNode, useContext } from 'react';

import { BaseEntity } from '@/pages/entity/api';
import { EntityActions } from './use-entity-actions';

interface EntityContextValue<T extends BaseEntity> {
  actions: EntityActions;
  data: T;
  entityType: string;
}

const EntityContext = createContext<EntityContextValue<BaseEntity> | null>(null);

export function EntityProvider<T extends BaseEntity>({
  actions,
  children,
  data,
  entityType,
}: {
  actions: EntityActions;
  children: ReactNode;
  data: T;
  entityType: string;
}) {
  return (
    <EntityContext.Provider
      value={{ actions, data, entityType } as EntityContextValue<BaseEntity>}>
      {children}
    </EntityContext.Provider>
  );
}

export function useEntity<T extends BaseEntity>(): EntityContextValue<T> {
  const ctx = useContext(EntityContext);
  if (!ctx) {
    throw new Error('useEntity must be used within EntityProvider');
  }

  return ctx as EntityContextValue<T>;
}
