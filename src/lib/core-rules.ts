export const TIME_SLOTS = ['08:00', '12:30', '15:30', '17:30'];
export function validSchedule(pickup: string, delivery: string, pickupTime: string, deliveryTime: string) {
  return Number.isFinite(Date.parse(pickup)) && Date.parse(delivery) > Date.parse(pickup)
    && TIME_SLOTS.includes(pickupTime) && TIME_SLOTS.includes(deliveryTime);
}
export function requiresEvidence(concern: string) { return concern !== 'logistics_concern'; }