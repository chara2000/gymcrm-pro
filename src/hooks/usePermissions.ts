'use client';

import { useAuthStore } from '@/store/useAuthStore';
import { rbacService } from '@/lib/auth/rbac';
import { useState, useEffect } from 'react';

export function usePermissions() {
  const { perfil } = useAuthStore();
  const [permisos, setPermisos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPermissions() {
      if (perfil?.rol) {
        const p = await rbacService.getPermissionsByRole(perfil.rol as any);
        setPermisos(p);
      }
      setLoading(false);
    }
    loadPermissions();
  }, [perfil?.rol]);

  const hasPermission = (slug: string) => {
    if (perfil?.rol === 'admin' || perfil?.rol === 'super_admin') return true;
    return permisos.includes(slug);
  };

  const isRole = (rol: string) => perfil?.rol === rol;

  return {
    hasPermission,
    isRole,
    loading,
    rol: perfil?.rol,
    permisos
  };
}
