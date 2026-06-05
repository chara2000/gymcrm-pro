'use client';

import { useState } from 'react';
import { 
  UserPlus, MessageSquare, Calendar, 
  Dumbbell, CheckCircle2, XCircle
} from 'lucide-react';
import { Lead, LeadStatus, crmService } from '../services/crmService';
import { KanbanBoard, KanbanColumn, KanbanItem } from '@/components/shared/KanbanBoard';
import { ModalDetalleLead } from './ModalDetalleLead';
import { ModalNuevoLead } from './ModalNuevoLead';
import { toast } from 'sonner';

interface LeadPipelineProps {
  leads: Lead[];
  onUpdate: () => void;
}

const COLUMNAS: KanbanColumn[] = [
  { id: 'nuevo', label: 'Nuevos', icon: UserPlus, color: 'text-info' },
  { id: 'contactado', label: 'Contactados', icon: MessageSquare, color: 'text-brand-terciario' },
  { id: 'visita_agendada', label: 'Cita / Visita', icon: Calendar, color: 'text-brand-primario' },
  { id: 'visito', label: 'Cortesía', icon: Dumbbell, color: 'text-advertencia' },
  { id: 'convertido', label: 'Convertidos', icon: CheckCircle2, color: 'text-exito' },
  { id: 'perdido', label: 'Perdidos', icon: XCircle, color: 'text-peligro' },
];

export function LeadPipeline({ leads, onUpdate }: LeadPipelineProps) {
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [leadToEdit, setLeadToEdit] = useState<Lead | null>(null);

  const handleCambiarEstado = async (id: string, nuevoEstado: string) => {
    try {
      await crmService.cambiarEstado(id, nuevoEstado as LeadStatus);
      toast.success('Fase del embudo actualizada');
      onUpdate();
    } catch (err) {
      toast.error('Error al actualizar fase');
    }
  };

  const mapLeadToKanbanItem = (lead: Lead): KanbanItem => {
    let priority: 'baja' | 'media' | 'alta' = 'media';
    if (lead.estado === 'nuevo') priority = 'alta';
    if (lead.estado === 'perdido') priority = 'baja';

    return {
      id: lead.id,
      title: lead.nombre_completo,
      subtitle: lead.interesado_en || lead.fuente,
      status: lead.estado,
      priority,
      fecha: new Date(lead.creado_en).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
    };
  };

  const kanbanItems = leads.map(mapLeadToKanbanItem);

  return (
    <div className="w-full">
      <KanbanBoard 
        columns={COLUMNAS} 
        items={kanbanItems} 
        onMoveItem={handleCambiarEstado}
        onItemClick={(id) => {
          const lead = leads.find(l => l.id === id);
          if (lead) setSelectedLead(lead);
        }}
        onEditItem={(id) => {
          const lead = leads.find(l => l.id === id);
          if (lead) setLeadToEdit(lead);
        }}
      />

      <ModalDetalleLead 
        lead={selectedLead}
        isOpen={!!selectedLead}
        onClose={() => setSelectedLead(null)}
        onUpdate={onUpdate}
        onEdit={() => {
            setLeadToEdit(selectedLead);
            setSelectedLead(null);
        }}
      />

      <ModalNuevoLead 
        isOpen={!!leadToEdit}
        lead={leadToEdit}
        onClose={() => setLeadToEdit(null)}
        onExito={onUpdate}
      />
    </div>
  );
}

