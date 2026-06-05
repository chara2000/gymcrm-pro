'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Save, Ruler, Activity, Target, Zap, Droplets, Flame, Heart, Brain } from 'lucide-react'
import { toast } from 'sonner'
import { memberService } from '@/modules/memberships/services/memberService'

interface Props {
  isOpen: boolean
  onClose: () => void
  miembroId: string
  initialData?: any
  onSuccess: (nuevasMedidas: any) => void
}

const EMPTY_FORM = {
  peso_kg: '',
  altura_cm: '',
  imc: '',             // auto-calculated
  grasa_corporal: '',
  masa_muscular: '',
  agua_corporal_pct: '',
  masa_osea_kg: '',
  grasa_visceral: '',
  metabolismo_basal: '',
  edad_corporal: '',
  cintura_cm: '',
  cadera_cm: '',
  pecho_cm: '',
  brazo_cm: '',
  muslo_cm: '',
  notas: '',
}

export function ModalRegistrarMedidas({ isOpen, onClose, miembroId, initialData, onSuccess }: Props) {
  const [cargando, setCargando] = useState(false)
  const [formData, setFormData] = useState(EMPTY_FORM)

  // Populate form when opening with existing data
  useEffect(() => {
    if (isOpen && initialData) {
      setFormData({
        peso_kg: initialData.peso_kg?.toString() || '',
        altura_cm: (initialData.altura_cm ?? initialData.estatura_cm)?.toString() || '',
        imc: initialData.imc?.toString() || '',
        grasa_corporal: (initialData.grasa_corporal ?? initialData.grasa_corporal_pct)?.toString() || '',
        masa_muscular: (initialData.masa_muscular ?? initialData.masa_muscular_kg)?.toString() || '',
        agua_corporal_pct: initialData.agua_corporal_pct?.toString() || '',
        masa_osea_kg: initialData.masa_osea_kg?.toString() || '',
        grasa_visceral: initialData.grasa_visceral?.toString() || '',
        metabolismo_basal: initialData.metabolismo_basal?.toString() || '',
        edad_corporal: initialData.edad_corporal?.toString() || '',
        cintura_cm: initialData.cintura_cm?.toString() || '',
        cadera_cm: initialData.cadera_cm?.toString() || '',
        pecho_cm: initialData.pecho_cm?.toString() || '',
        brazo_cm: initialData.brazo_cm?.toString() || '',
        muslo_cm: initialData.muslo_cm?.toString() || '',
        notas: initialData.notas || '',
      })
    } else if (isOpen) {
      setFormData(EMPTY_FORM)
    }
  }, [isOpen, initialData])

  // Auto-calculate IMC from peso + altura
  useEffect(() => {
    const peso = parseFloat(formData.peso_kg)
    const altura = parseFloat(formData.altura_cm) / 100
    if (peso > 0 && altura > 0) {
      setFormData(prev => ({ ...prev, imc: (peso / (altura * altura)).toFixed(1) }))
    } else if (!initialData?.imc) {
      setFormData(prev => ({ ...prev, imc: '' }))
    }
  }, [formData.peso_kg, formData.altura_cm])

  const set = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFormData(prev => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.peso_kg) {
      toast.error('El peso es obligatorio')
      return
    }

    try {
      setCargando(true)
      const pv = (val: string) => { const p = parseFloat(val); return isNaN(p) ? null : p }
      const pi = (val: string, max: number) => { const p = parseInt(val); return isNaN(p) ? null : Math.min(p, max) }

      // IMPORTANTE: 'imc' es columna GENERATED ALWAYS AS en Supabase.
      // Postgres la calcula sola a partir de peso_kg y altura_cm.
      // NO se puede incluir en el insert — lanzaría el error "cannot insert a non-default value into column imc".
      const payload = {
        peso_kg: pv(formData.peso_kg),
        altura_cm: pv(formData.altura_cm),
        // imc: omitido — generado automáticamente por la BD
        grasa_corporal: pv(formData.grasa_corporal),
        grasa_corporal_pct: pv(formData.grasa_corporal),  // sync both aliases
        masa_muscular: pv(formData.masa_muscular),
        masa_muscular_kg: pv(formData.masa_muscular),     // sync both aliases
        agua_corporal_pct: pv(formData.agua_corporal_pct),
        masa_osea_kg: pv(formData.masa_osea_kg),
        grasa_visceral: pi(formData.grasa_visceral, 99),
        metabolismo_basal: pi(formData.metabolismo_basal, 9999),
        edad_corporal: pi(formData.edad_corporal, 99),
        cintura_cm: pv(formData.cintura_cm),
        cadera_cm: pv(formData.cadera_cm),
        pecho_cm: pv(formData.pecho_cm),
        brazo_cm: pv(formData.brazo_cm),
        muslo_cm: pv(formData.muslo_cm),
        notas: formData.notas || null,
      }

      const data = await memberService.registrarMedidas(miembroId, payload as any)
      toast.success('¡Métricas sincronizadas con éxito!')
      onSuccess(data)
      onClose()
    } catch (error: any) {
      console.error('Error registrarMedidas:', error)
      toast.error(error?.message || 'Error al guardar las medidas')
    } finally {

      setCargando(false)
    }
  }

  if (!isOpen) return null

  const inputCls = "w-full bg-white/[0.03] border border-white/10 rounded-2xl pl-16 pr-6 h-14 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
  const inputSmCls = "w-full bg-white/[0.03] border border-white/10 rounded-xl pl-14 pr-4 h-12 text-sm font-bold text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none"
  const iconWrap = "absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all"

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/90 backdrop-blur-md"
        />

        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 30 }}
          className="relative w-full max-w-3xl bg-[#0A0A0B] border border-white/10 p-10 rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6)] my-8"
        >
          {/* Decoración */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primario/5 blur-[100px] -z-10" />

          <div className="flex justify-between items-center mb-10">
            <div className="space-y-1">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">
                {initialData ? 'Ajustar' : 'Registrar'} <span className="text-brand-primario">Métricas</span>
              </h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
                Corporeal Intel & Biométrica — 12 campos BIA completos
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all flex items-center justify-center group"
            >
              <X size={20} className="group-hover:rotate-90 transition-transform" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">

            {/* ── SECCIÓN 1: Básicos ─────────────────── */}
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 mb-4">
                — Datos Básicos —
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Peso */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-brand-primario tracking-[0.2em] ml-1">
                    Masa Corporal (KG) *
                  </label>
                  <div className="relative group">
                    <div className={iconWrap}><Activity className="text-brand-primario" size={16} /></div>
                    <input type="number" step="0.1" required value={formData.peso_kg} onChange={set('peso_kg')}
                      className={inputCls} placeholder="70.0" />
                  </div>
                </div>
                {/* Estatura */}
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Estatura (CM)</label>
                  <div className="relative group">
                    <div className={iconWrap}><Ruler className="text-brand-primario" size={16} /></div>
                    <input type="number" value={formData.altura_cm} onChange={set('altura_cm')}
                      className={inputCls} placeholder="170" />
                  </div>
                </div>
              </div>
            </div>

            {/* ── IMC Display (auto-calculado, solo lectura) ── */}
            <div className="p-6 rounded-[28px] bg-brand-primario/5 border border-brand-primario/10 flex items-center justify-between relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-brand-primario/5 to-transparent pointer-events-none" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-brand-primario/20 flex items-center justify-center border border-brand-primario/30">
                  <Activity size={20} className="text-brand-primario animate-pulse" />
                </div>
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.4em] text-brand-primario">Índice de Masa Corporal</p>
                  <p className="text-[10px] font-bold text-white/40 italic">Auto-calculado · No editable</p>
                </div>
              </div>
              <div className="text-right relative z-10">
                <span className="text-5xl font-black italic tracking-tighter text-brand-primario font-mono">
                  {formData.imc || '—'}
                </span>
                {formData.imc && (
                  <p className="text-[9px] font-black uppercase tracking-widest mt-1 text-white/40">
                    {parseFloat(formData.imc) < 18.5 ? 'Bajo peso' :
                     parseFloat(formData.imc) < 25 ? 'Peso normal' :
                     parseFloat(formData.imc) < 30 ? 'Sobrepeso' : 'Obesidad'}
                  </p>
                )}
              </div>
            </div>

            {/* ── SECCIÓN 2: BIA Avanzado ─────────────── */}
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 mb-4">
                — Composición Corporal BIA —
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { key: 'grasa_corporal', label: '% Grasa Corporal', icon: <Flame size={14} className="text-brand-primario" />, placeholder: '15.4', step: '0.1' },
                  { key: 'masa_muscular', label: 'Masa Muscular (KG)', icon: <Target size={14} className="text-brand-primario" />, placeholder: '32.1', step: '0.1' },
                  { key: 'agua_corporal_pct', label: '% Agua Corporal', icon: <Droplets size={14} className="text-brand-primario" />, placeholder: '55.0', step: '0.1' },
                  { key: 'masa_osea_kg', label: 'Masa Ósea (KG)', icon: <Activity size={14} className="text-brand-primario" />, placeholder: '2.8', step: '0.1' },
                  { key: 'grasa_visceral', label: 'Grasa Visceral (Nivel)', icon: <Zap size={14} className="text-brand-primario" />, placeholder: '5', step: '1' },
                  { key: 'metabolismo_basal', label: 'Metabolismo Basal (kcal)', icon: <Brain size={14} className="text-brand-primario" />, placeholder: '1650', step: '1' },
                  { key: 'edad_corporal', label: 'Edad Corporal (años)', icon: <Heart size={14} className="text-brand-primario" />, placeholder: '28', step: '1' },
                ].map(({ key, label, icon, placeholder, step }) => (
                  <div key={key} className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.15em] ml-1">{label}</label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                        {icon}
                      </div>
                      <input
                        type="number" step={step}
                        value={(formData as any)[key]}
                        onChange={set(key as keyof typeof EMPTY_FORM)}
                        className={inputSmCls}
                        placeholder={placeholder}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── SECCIÓN 3: Perímetros ─────────────── */}
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-white/30 mb-4">
                — Perímetros Corporales (CM) —
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { key: 'cintura_cm', label: 'Cintura' },
                  { key: 'cadera_cm', label: 'Cadera' },
                  { key: 'pecho_cm', label: 'Pecho' },
                  { key: 'brazo_cm', label: 'Bíceps' },
                  { key: 'muslo_cm', label: 'Muslo' },
                ].map(({ key, label }) => (
                  <div key={key} className="space-y-2">
                    <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.15em] ml-1">{label}</label>
                    <div className="relative group">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-brand-primario/5 flex items-center justify-center border border-brand-primario/10 group-focus-within:bg-brand-primario/20 transition-all">
                        <Ruler size={14} className="text-brand-primario" />
                      </div>
                      <input
                        type="number" step="0.1"
                        value={(formData as any)[key]}
                        onChange={set(key as keyof typeof EMPTY_FORM)}
                        className={inputSmCls}
                        placeholder="—"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── SECCIÓN 4: Notas ─────────────────── */}
            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase text-white/40 tracking-[0.2em] ml-1">Notas del Entrenador</label>
              <textarea
                value={formData.notas}
                onChange={set('notas')}
                rows={2}
                placeholder="Observaciones, estado del miembro, condiciones especiales..."
                className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-5 py-4 text-sm font-medium text-white placeholder:text-white/10 focus:border-brand-primario/30 focus:bg-white/[0.05] transition-all outline-none resize-none"
              />
            </div>

            {/* ── Acciones ─────────────────────────── */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-14 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/40 hover:bg-white/5 transition-all"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={cargando}
                className="flex-[2] h-14 rounded-2xl bg-brand-primario text-black text-[11px] font-black uppercase tracking-[0.3em] hover:bg-white transition-all flex items-center justify-center gap-3 shadow-[0_20px_40px_rgba(193,244,41,0.2)] disabled:opacity-50 group/btn"
              >
                {cargando ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    Sincronizando...
                  </span>
                ) : (
                  <>
                    <Save size={16} className="group-hover/btn:scale-110 transition-transform" />
                    {initialData ? 'Actualizar Registro' : 'Guardar Registro'}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
