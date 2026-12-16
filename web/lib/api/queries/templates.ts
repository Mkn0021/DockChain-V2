"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

import type { RequestBodyOf, ResponseOf } from "@/lib/api/response-of";

type TemplatesPath = "/organizations/{organizationId}/templates/";
type TemplatesList = ResponseOf<TemplatesPath, "get">;
type TemplateRow = TemplatesList["data"][number];
type TemplateBody = RequestBodyOf<TemplatesPath, "post">;
type TemplateResult = ResponseOf<TemplatesPath, "post">;

export const templatesKeys = {
  all: (orgId: string) => ["settings", "templates", orgId] as const,
  page: (orgId: string, limit: number, offset: number) =>
    [...templatesKeys.all(orgId), { limit, offset }] as const,
};

function fetchTemplates(
  orgId: string,
  limit: number,
  offset: number
): Promise<TemplatesList> {
  return apiFetch<TemplatesList>(
    `/organizations/${orgId}/templates/?limit=${limit}&offset=${offset}`
  );
}

function archiveTemplate(
  orgId: string,
  templateId: string
): Promise<TemplateRow> {
  return apiFetch<TemplateRow>(
    `/organizations/${orgId}/templates/${templateId}`,
    { method: "DELETE" }
  );
}

function createTemplate(
  orgId: string,
  body: TemplateBody
): Promise<TemplateResult> {
  return apiFetch<TemplateResult>(`/organizations/${orgId}/templates/`, {
    method: "POST",
    body,
  });
}

export function useTemplates(orgId: string, limit = 100, offset = 0) {
  return useQuery({
    queryKey: templatesKeys.page(orgId, limit, offset),
    queryFn: () => fetchTemplates(orgId, limit, offset),
  });
}

export function useArchiveTemplate(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (templateId: string) => archiveTemplate(orgId, templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templatesKeys.all(orgId) });
    },
  });
}

export function useCreateTemplate(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TemplateBody) => createTemplate(orgId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templatesKeys.all(orgId) });
    },
  });
}

// ---- Template detail + preview -------------------------------------------

type TemplateDetailPath =
  "/organizations/{organizationId}/templates/{templateId}";
export type TemplateDetail = ResponseOf<TemplateDetailPath, "get">;
export type TemplateVersionRow = TemplateDetail["versions"][number];

export const templateDetailKeys = {
  detail: (orgId: string, templateId: string) =>
    [...templatesKeys.all(orgId), "detail", templateId] as const,
};

function fetchTemplateDetail(
  orgId: string,
  templateId: string
): Promise<TemplateDetail> {
  return apiFetch<TemplateDetail>(
    `/organizations/${orgId}/templates/${templateId}`
  );
}

export function useTemplateDetail(
  orgId: string | undefined,
  templateId: string | null
) {
  return useQuery({
    queryKey: templateDetailKeys.detail(orgId ?? "", templateId ?? ""),
    queryFn: () => fetchTemplateDetail(orgId as string, templateId as string),
    enabled: Boolean(orgId && templateId),
  });
}

export function selectLatestPublishedVersion(
  versions: TemplateVersionRow[]
): TemplateVersionRow | null {
  let best: TemplateVersionRow | null = null;
  for (const version of versions) {
    if (version.status !== "published") {
      continue;
    }
    if (!best || version.version > best.version) {
      best = version;
    }
  }
  return best;
}

type PreviewPath =
  "/organizations/{organizationId}/templates/{templateId}/versions/{versionId}/preview";
type PreviewBody = RequestBodyOf<PreviewPath, "post">;
export type PreviewResult = ResponseOf<PreviewPath, "post">;

function previewTemplateVersion(
  orgId: string,
  templateId: string,
  versionId: string,
  body: PreviewBody
): Promise<PreviewResult> {
  return apiFetch<PreviewResult>(
    `/organizations/${orgId}/templates/${templateId}/versions/${versionId}/preview`,
    { method: "POST", body }
  );
}

export function usePreviewTemplateVersion(orgId: string) {
  return useMutation({
    mutationFn: ({
      templateId,
      versionId,
      data,
    }: {
      templateId: string;
      versionId: string;
      data: PreviewBody["data"];
    }) =>
      previewTemplateVersion(orgId, templateId, versionId, {
        data,
      } as PreviewBody),
  });
}

// ---- Update template (name/description) --------------------------------

type UpdateTemplatePath =
  "/organizations/{organizationId}/templates/{templateId}";
type UpdateTemplateBody = RequestBodyOf<UpdateTemplatePath, "patch">;
type UpdateTemplateResult = ResponseOf<UpdateTemplatePath, "patch">;

function updateTemplate(
  orgId: string,
  templateId: string,
  body: UpdateTemplateBody
): Promise<UpdateTemplateResult> {
  return apiFetch<UpdateTemplateResult>(
    `/organizations/${orgId}/templates/${templateId}`,
    { method: "PATCH", body }
  );
}

export function useUpdateTemplate(orgId: string, templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateTemplateBody) =>
      updateTemplate(orgId, templateId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: templateDetailKeys.detail(orgId, templateId),
      });
      queryClient.invalidateQueries({ queryKey: templatesKeys.all(orgId) });
    },
  });
}

// ---- Template versions ---------------------------------------------------

type VersionCreatePath =
  "/organizations/{organizationId}/templates/{templateId}/versions";
type VersionCreateBody = RequestBodyOf<VersionCreatePath, "post">;
type VersionCreateResult = ResponseOf<VersionCreatePath, "post">;

type VersionUpdatePath =
  "/organizations/{organizationId}/templates/{templateId}/versions/{versionId}";
type VersionUpdateBody = RequestBodyOf<VersionUpdatePath, "patch">;
type VersionUpdateResult = ResponseOf<VersionUpdatePath, "patch">;

type VersionPublishPath =
  "/organizations/{organizationId}/templates/{templateId}/versions/{versionId}/publish";
type VersionPublishResult = ResponseOf<VersionPublishPath, "post">;

function createTemplateVersion(
  orgId: string,
  templateId: string,
  body: VersionCreateBody
): Promise<VersionCreateResult> {
  return apiFetch<VersionCreateResult>(
    `/organizations/${orgId}/templates/${templateId}/versions`,
    { method: "POST", body }
  );
}

function updateTemplateVersion(
  orgId: string,
  templateId: string,
  versionId: string,
  body: VersionUpdateBody
): Promise<VersionUpdateResult> {
  return apiFetch<VersionUpdateResult>(
    `/organizations/${orgId}/templates/${templateId}/versions/${versionId}`,
    { method: "PATCH", body }
  );
}

function publishTemplateVersion(
  orgId: string,
  templateId: string,
  versionId: string
): Promise<VersionPublishResult> {
  return apiFetch<VersionPublishResult>(
    `/organizations/${orgId}/templates/${templateId}/versions/${versionId}/publish`,
    { method: "POST" }
  );
}

function invalidateTemplateVersions(
  queryClient: ReturnType<typeof useQueryClient>,
  orgId: string,
  templateId: string
) {
  queryClient.invalidateQueries({
    queryKey: templateDetailKeys.detail(orgId, templateId),
  });
  queryClient.invalidateQueries({ queryKey: templatesKeys.all(orgId) });
}

export function useCreateTemplateVersion(orgId: string, templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: VersionCreateBody) =>
      createTemplateVersion(orgId, templateId, body),
    onSuccess: () => invalidateTemplateVersions(queryClient, orgId, templateId),
  });
}

export function useUpdateTemplateVersion(orgId: string, templateId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      versionId,
      body,
    }: {
      versionId: string;
      body: VersionUpdateBody;
    }) => updateTemplateVersion(orgId, templateId, versionId, body),
    onSuccess: () => invalidateTemplateVersions(queryClient, orgId, templateId),
  });
}

export function usePublishTemplateVersion(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      versionId,
    }: {
      templateId: string;
      versionId: string;
    }) => publishTemplateVersion(orgId, templateId, versionId),
    onSuccess: (_result, { templateId }) =>
      invalidateTemplateVersions(queryClient, orgId, templateId),
  });
}

export function selectDraftVersion(
  versions: TemplateVersionRow[]
): TemplateVersionRow | null {
  let best: TemplateVersionRow | null = null;
  for (const version of versions) {
    if (version.status !== "draft") {
      continue;
    }
    if (!best || version.version > best.version) {
      best = version;
    }
  }
  return best;
}
