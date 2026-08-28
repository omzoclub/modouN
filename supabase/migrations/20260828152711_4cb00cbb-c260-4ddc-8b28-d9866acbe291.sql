CREATE POLICY "medicine_images_owner_read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'medicine-images' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "medicine_images_owner_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'medicine-images' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "medicine_images_owner_update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'medicine-images' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'medicine-images' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "medicine_images_owner_delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'medicine-images' AND (storage.foldername(name))[1] = auth.uid()::text);
