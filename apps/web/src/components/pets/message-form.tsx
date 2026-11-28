'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { CheckCircle2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { createMessageSchema, type CreateMessageInput } from '@petfinder/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { messagesApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/utils';

type MessageFormValues = z.input<typeof createMessageSchema>;

interface MessageFormProps {
  petId: string;
  onSent?: () => void;
}

export function MessageForm({ petId, onSent }: MessageFormProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [sent, setSent] = React.useState(false);

  const defaults = React.useMemo<MessageFormValues>(
    () => ({
      petId,
      body: '',
      senderName: user?.name ?? '',
      senderEmail: user?.email ?? '',
      senderPhone: user?.phone ?? '',
    }),
    [petId, user],
  );

  const form = useForm<MessageFormValues>({
    resolver: zodResolver(createMessageSchema),
    defaultValues: defaults,
  });

  React.useEffect(() => {
    form.reset(defaults);
  }, [defaults, form]);

  const onSubmit = async (values: MessageFormValues) => {
    try {
      const payload: CreateMessageInput = {
        petId: values.petId,
        body: values.body,
        senderName: values.senderName || undefined,
        senderEmail: values.senderEmail || undefined,
        senderPhone: values.senderPhone || undefined,
      };
      await messagesApi.create(payload);
      form.setValue('body', '');
      setSent(true);
      toast.success('Mensaje enviado al dueño.');
      queryClient.invalidateQueries({ queryKey: queryKeys.messages.byPet(petId) });
      onSent?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Escribe tu mensaje *</FormLabel>
              <FormControl><Textarea rows={4} placeholder="Hola, creo haber visto a tu mascota…" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="senderName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tu nombre</FormLabel>
                <FormControl><Input autoComplete="name" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="senderEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tu correo</FormLabel>
                <FormControl><Input type="email" autoComplete="email" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="senderPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tu teléfono</FormLabel>
                <FormControl><Input type="tel" autoComplete="tel" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {sent && (
          <p role="status" className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm text-success">
            <CheckCircle2 className="size-4" /> Mensaje enviado correctamente.
          </p>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          <Send /> {form.formState.isSubmitting ? 'Enviando…' : 'Enviar mensaje'}
        </Button>
      </form>
    </Form>
  );
}
