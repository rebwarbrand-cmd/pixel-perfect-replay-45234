ALTER TABLE public.profiles ADD COLUMN username text, ADD COLUMN avatar_path text, ADD COLUMN compact_tables boolean NOT NULL DEFAULT false, ADD COLUMN show_help boolean NOT NULL DEFAULT true;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$'), ADD CONSTRAINT profiles_avatar_owner CHECK (avatar_path IS NULL OR avatar_path LIKE id::text || '/%');
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles (lower(username)) WHERE username IS NOT NULL;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profile photos owner and manager read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'profile-photos' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'manager')));
CREATE POLICY "Profile photos owner upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'profile-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Profile photos owner delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'profile-photos' AND (storage.foldername(name))[1] = auth.uid()::text);