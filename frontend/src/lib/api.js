// Thin wrapper around the backend REST API. All calls go through axiosInstance,
// which attaches the Clerk bearer token automatically when signed in.
import axiosInstance from '../utils/axiosInstance';

// ---- Tickets ----
export async function fetchTickets(params = {}) {
  const { data } = await axiosInstance.get('api/tickets/', { params });
  return data;
}

export async function fetchStats() {
  const { data } = await axiosInstance.get('api/tickets/stats/');
  return data;
}

export async function createTicket(payload) {
  const { data } = await axiosInstance.post('api/tickets/', payload);
  return data;
}

export async function updateTicket(id, payload) {
  const { data } = await axiosInstance.patch(`api/tickets/${id}/`, payload);
  return data;
}

export async function deleteTicket(id) {
  await axiosInstance.delete(`api/tickets/${id}/`);
}

// Assign the ticket to the current user ("take it").
export async function assignTicketToMe(id) {
  const { data } = await axiosInstance.post(`api/tickets/${id}/assign_me/`);
  return data;
}

// ---- Members (assignable team users) ----
export async function fetchMembers() {
  const { data } = await axiosInstance.get('api/members/');
  return data;
}

// ---- Requestors ----
export async function fetchRequestors(params = {}) {
  const { data } = await axiosInstance.get('api/requestors/', { params });
  return data;
}

export async function createRequestor(payload) {
  const { data } = await axiosInstance.post('api/requestors/', payload);
  return data;
}

export async function updateRequestor(id, payload) {
  const { data } = await axiosInstance.patch(`api/requestors/${id}/`, payload);
  return data;
}

export async function deleteRequestor(id) {
  await axiosInstance.delete(`api/requestors/${id}/`);
}

// ---- Public (unauthenticated) submission ----
// Sent as multipart so screenshots can ride along. `images` is a File[].
export async function submitPublicTicket({ images = [], ...fields }) {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v ?? ''));
  images.forEach((file) => fd.append('images', file));
  const { data } = await axiosInstance.post('api/public/tickets/', fd);
  return data;
}

// Upload screenshots to an existing ticket (authenticated).
export async function uploadAttachments(id, images = []) {
  const fd = new FormData();
  images.forEach((file) => fd.append('images', file));
  const { data } = await axiosInstance.post(`api/tickets/${id}/attachments/`, fd);
  return data;
}

export async function deleteAttachment(ticketId, attachmentId) {
  await axiosInstance.delete(`api/tickets/${ticketId}/attachments/${attachmentId}/`);
}
