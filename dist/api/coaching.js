import { APIError } from "../extends/api_errors.js";
import { API_URL } from "./helpers.js";
const Routes = {
    Coach: {
        getAll: `${API_URL}/coaching/coach`,
        get: (id) => `${API_URL}/coaching/coach/${id}`,
        getTickets: (coach_id) => `${API_URL}/coaching/coach/${coach_id}/tickets`,
        /** This endpoint needs authentication */
        create: `${API_URL}/coaching/coach`,
        /** This endpoint needs authentication */
        update: (id) => `${API_URL}/coaching/coach/${id}`,
        /** This endpoint needs authentication */
        delete: (id) => `${API_URL}/coaching/coach/${id}`,
    },
    Student: {
        get: (id) => `${API_URL}/coaching/students/${id}`,
        getTickets: (id) => `${API_URL}/coaching/students/${id}/tickets`,
        /** This endpoint needs authentication */
        create: `${API_URL}/coaching/students`,
    },
    Tickets: {
        get: (id) => `${API_URL}/coaching/tickets/${id}`,
        /** This endpoint needs authentication */
        create: `${API_URL}/coaching/tickets`,
        /** This endpoint needs authentication */
        update: (id) => `${API_URL}/coaching/tickets/${id}`,
        /** This endpoint needs authentication */
        claim: (id, coach_id) => `${API_URL}/coaching/tickets/${id}/claim?coachId=${coach_id}`,
        /** This endpoint needs authentication */
        delete: (id) => `${API_URL}/coaching/tickets/${id}`,
    },
};
async function request(path, method = "GET", token, body) {
    const headers = { "Content-Type": "application/json" };
    if (token)
        headers.Authorization = token;
    const response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
        const error = (await response.json().catch(() => ({})));
        throw new APIError({
            code: response.status,
            api_message: error.message ?? "Unknown error",
            path,
            method,
        }, "The API responded with an error.");
    }
    return (await response.json());
}
function required(value, name) {
    if (!value)
        throw new Error(`You must provide ${name} to this function.`);
    return value;
}
export const CoachingAPI = {
    coaches: {
        getAll: async () => {
            const response = await fetch(Routes.Coach.getAll, { method: "GET" });
            const data = (await response.json());
            return data;
        },
        get: async (id) => {
            if (!id)
                throw new Error("You must provide a coach id to this function.");
            const response = await fetch(Routes.Coach.get(id), { method: "GET" });
            const data = (await response.json());
            return data;
        },
        getTickets: async (coach_id) => {
            if (!coach_id)
                throw new Error("You must provide a coach id to this function.");
            const response = await fetch(Routes.Coach.getTickets(coach_id), {
                method: "GET",
            });
            const data = (await response.json());
            return data;
        },
        create: async (token, data) => {
            if (!token)
                throw new Error("You must provide an authorization token to this function.");
            const response = await fetch(Routes.Coach.create, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                },
                body: JSON.stringify(data),
            });
            if (response.status === 200) {
                return (await response.json());
            }
            else {
                console.error(response.body);
                return null;
            }
        },
        update: async (token, id, data) => {
            if (!token)
                throw new Error("You must provide an authorization token to this function.");
            if (!id)
                throw new Error("You must provide a coach id to this function.");
            const response = await fetch(Routes.Coach.update(id), {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                },
                body: JSON.stringify(data),
            });
            if (response.status !== 200) {
                const data = (await response
                    .json()
                    .catch(() => ({ message: "Unknown error" })));
                throw new APIError({
                    code: response.status,
                    api_message: data.message ?? "Unknown error",
                    path: Routes.Coach.update(id),
                    method: "PATCH",
                }, "The API responded with an error.");
            }
            return (await response.json());
        },
        /** This function will return either a boolean<true> result or throw an error. */
        delete: async (token, id) => {
            if (!token)
                throw new Error("You must provide an authorization token to this function.");
            if (!id)
                throw new Error("You must provide a coach id to this function.");
            const response = await fetch(Routes.Coach.delete(id), {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                },
            });
            if (response.status !== 200) {
                const data = (await response
                    .json()
                    .catch(() => ({ message: "Unknown error" })));
                throw new APIError({
                    code: response.status,
                    api_message: data.message ?? "Unknown error",
                    path: Routes.Coach.delete(id),
                    method: "DELETE",
                }, "The API responded with an error.");
            }
            return true;
        },
    },
    students: {
        get: async (id) => {
            if (!id)
                throw new Error("You must provide a student id to this function.");
            const response = await fetch(Routes.Student.get(id), { method: "GET" });
            return (await response.json());
        },
        create: async (token, data) => {
            if (!token)
                throw new Error("You must provide an authorization token to this function.");
            const response = await fetch(Routes.Student.create, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token,
                },
                body: JSON.stringify(data),
            });
            if (response.status !== 201) {
                const data = (await response
                    .json()
                    .catch(() => ({ message: "Unknown error" })));
                throw new APIError({
                    code: response.status,
                    api_message: data.message ?? "Unknown error",
                    path: Routes.Student.create,
                    method: "POST",
                }, "The API responded with an error.");
            }
            return (await response.json());
        },
        getTickets: async (id) => {
            if (!id)
                throw new Error("You must provide a student id to this function.");
            const response = await fetch(Routes.Student.getTickets(id), {
                method: "GET",
            });
            const tickets = await response.json();
            return tickets;
        },
    },
    tickets: {
        get: async (messageId) => request(Routes.Tickets.get(required(messageId, "a message id"))),
        create: async (token, data) => request(Routes.Tickets.create, "POST", required(token, "a token"), data),
        update: async (token, messageId, data) => request(Routes.Tickets.update(required(messageId, "a message id")), "PATCH", required(token, "a token"), data),
        delete: async (token, messageId) => request(Routes.Tickets.delete(required(messageId, "a message id")), "DELETE", required(token, "a token")),
        claim: async (token, messageId, coach_id) => request(Routes.Tickets.claim(required(messageId, "a message id"), required(coach_id, "a coach id")), "POST", required(token, "a token")),
    },
};
