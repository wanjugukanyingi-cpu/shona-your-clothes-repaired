import {describe,it,expect} from 'vitest';
import {fundiActions,riderAvailability} from './order-workflow';
describe('shared operational controls',()=>{
 it('offers receipt only after delivery to fundi',()=>{
  expect(fundiActions('collected','accepted')).toEqual([]);
  expect(fundiActions('at_fundi','accepted').map(a=>a.action)).toEqual(['receive']);
 });
 it('offers repair only after fundi receipt',()=>{
  expect(fundiActions('receipt_confirmed','accepted').map(a=>a.action)).toEqual(['repair']);
 });
 it('offers repair completion before dispatch readiness',()=>{
  expect(fundiActions('repairing','accepted').map(a=>a.action)).toEqual(['finish']);
  expect(fundiActions('repair_complete','accepted').map(a=>a.action)).toEqual(['ready']);
 });
 it('offers fundi handover only once return rider is assigned',()=>{
  expect(fundiActions('ready_dispatch','accepted')).toEqual([]);
  expect(fundiActions('return_assigned','accepted').map(a=>a.action)).toEqual(['handover']);
 });
 it('does not offer repair controls to declined bookings',()=>{
  expect(fundiActions('receipt_confirmed','declined')).toEqual([]);
 });
 it('keeps rider Idle, On Assignment and Offline distinct',()=>{
  expect(riderAvailability(true,false)).toBe('Idle');
  expect(riderAvailability(true,true)).toBe('On Assignment');
  expect(riderAvailability(false,true)).toBe('On Assignment');
  expect(riderAvailability(false,false)).toBe('Offline');
 });
});
