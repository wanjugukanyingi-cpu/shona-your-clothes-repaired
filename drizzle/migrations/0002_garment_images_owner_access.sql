drop policy if exists "garment images owner insert" on storage.objects;
drop policy if exists "garment images owner select" on storage.objects;
drop policy if exists "garment images owner delete" on storage.objects;
create policy "garment images owner insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'garment-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "garment images owner select"
  on storage.objects for select to authenticated
  using (bucket_id = 'garment-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "garment images owner delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'garment-images' and (storage.foldername(name))[1] = auth.uid()::text);