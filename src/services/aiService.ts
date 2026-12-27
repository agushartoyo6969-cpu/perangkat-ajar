import type {
  CPData,
  DocumentType,
  MasterLearningData,
  TeacherIdentity,
  TujuanPembelajaran,
} from '../types/learning';

export interface MasterPlanAIResponse {
  cp: CPData;
  tpList: TujuanPembelajaran[];
  protaCatatan?: string;
}

export async function generateMasterPlanAI(identity: TeacherIdentity): Promise<MasterPlanAIResponse> {
  const res = await fetch('/api/ai/master-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menyusun Master Learning Data dengan AI.');
  }
  return data;
}

export async function verifyCPReferenceAI(identity: TeacherIdentity): Promise<CPData> {
  const res = await fetch('/api/ai/verify-cp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal mencari referensi Capaian Pembelajaran.');
  }
  return data;
}

export async function generateDocumentAI<T>(params: {
  docType: DocumentType;
  masterData: MasterLearningData;
  selectedTpIds?: string[];
  customInstruction?: string;
}): Promise<T> {
  const res = await fetch('/api/ai/generate-document', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menyusun dokumen perangkat pembelajaran.');
  }
  return data.content as T;
}
