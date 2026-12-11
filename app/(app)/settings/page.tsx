'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useRequireSession } from '@/hooks/use-session';
import { supabase } from '@/lib/supabase';

export default function SettingsPage() {
  const { session } = useRequireSession();
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>You are signed in as</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm font-medium">{session?.user.email}</p>
          <Button
            variant="outline"
            onClick={async () => {
              await supabase.auth.signOut();
              router.replace('/login');
            }}
          >
            Sign out
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your data</CardTitle>
          <CardDescription>
            Documents are stored in a private bucket and only searchable by you. Deleting a document removes the file, its
            searchable text and embeddings, and the chats about it. Provider-side backups may persist for a limited time and
            are outside this app&apos;s control.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
