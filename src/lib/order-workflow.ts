import { z } from 'zod';

export const stageLabels: Record<string, string> = {
  pending_collection: 'Awaiting collection', pickup_assigned: 'Pickup rider assigned',
  rider_to_customer: 'Rider coming to customer', collected: 'Garment collected',
  at_fundi: 'Delivered to fundi', receipt_confirmed: 'Fundi confirmed receipt',
  repairing: 'Repair in progress', repair_complete: 'Repair complete',
  ready_dispatch: 'Ready for dispatch', return_assigned: 'Return rider assigned',
  handed_to_rider: 'Fundi confirmed handover', return_collected: 'Return garment collected',
  out_for_delivery: 'Out for delivery', completed: 'Completed',
};
export const stageLabel = (stage: string) => stageLabels[stage] ?? stage.replaceAll('_', ' ');
export const fundiActions = (stage: string, acceptance: string): Array<{ action: 'accept'|'decline'|'receive'|'repair'|'finish'|'ready'|'handover'; label: string }> => {
  if (acceptance === 'awaiting_acceptance') return [{action:'accept',label:'Accept booking'},{action:'decline',label:'Decline booking'}];
  if (acceptance !== 'accepted') return [];
  switch (stage) {
    case 'at_fundi': return [{action:'receive',label:'Confirm garment receipt'}];
    case 'receipt_confirmed': return [{action:'repair',label:'Start repair'}];
    case 'repairing': return [{action:'finish',label:'Complete repair'}];
    case 'repair_complete': return [{action:'ready',label:'Ready for Dispatch'}];
    case 'return_assigned': return [{action:'handover',label:'Confirm handover to rider'}];
    default: return [];
  }
};
export function riderAvailability(available: boolean, active: boolean) {
  return active ? 'On Assignment' : available ? 'Idle' : 'Offline';
}
const nullableText = z.string().nullable();
export const operationsSchema = z.object({
  order: z.object({id:z.string(),reference:z.string(),stage:z.string(),updated_at:z.string(),fundi_status:z.string()}),
  events: z.array(z.object({id:z.string(),stage:z.string(),actor_id:nullableText,actor_name:z.string(),actor_kind:z.string(),created_at:z.string()})),
  tasks: z.array(z.object({id:z.string(),leg:z.string(),state:z.string(),rider_id:nullableText,rider_name:nullableText,offer_expires_at:nullableText})).default([]),
  contacts: z.array(z.object({id:z.string(),name:z.string(),kind:z.string(),phone:nullableText,area:nullableText,latitude:z.number().nullable(),longitude:z.number().nullable()})).default([]),
  garments: z.array(z.object({issue:z.string(),location:z.string(),notes:z.string()})).default([]),
  issues: z.array(z.object({id:z.string(),kind:z.string(),description:z.string(),state:z.string(),reporter_name:z.string(),created_at:z.string(),resolution:nullableText,resolved_at:nullableText})).default([]),
  communications: z.array(z.object({id:z.string(),sender_name:z.string(),sender_id:z.string(),body:z.string(),created_at:z.string()})).default([]),
  audit: z.array(z.object({id:z.string(),action:z.string(),reason:z.string(),actor_name:z.string(),created_at:z.string(),condition_note:nullableText,receiver_name:nullableText,acknowledged:z.boolean()})).default([]),
  customer: z.object({name:nullableText,phone:nullableText,address:nullableText}).optional(),
});
export type OrderOperations = z.infer<typeof operationsSchema>;