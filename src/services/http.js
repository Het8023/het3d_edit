import axios from "axios";
import { ElMessage } from "element-plus";
import { baseUrl } from "../config/env";

function isAbsoluteUrl(url) {
    return /^https?:\/\//i.test(String(url || ""));
}

function normalizeRequestUrl(url) {
    const requestUrl = String(url || "").trim();
    if (isAbsoluteUrl(requestUrl) || requestUrl.startsWith("/")) return requestUrl;
    return `/${requestUrl}`;
}

export const http = axios.create({
    baseURL: baseUrl,
    timeout: 10000,
    withCredentials: true,
    validateStatus(status) {
        return status >= 200 && status <= 500;
    },
});

http.interceptors.response.use(
    (response) => {
        const status = response.data?.code || response.status;
        const message = response.data?.msg || response.data?.error_description || "未知错误";
        if (status !== 200 && status !== 201) {
            if (!response.config?.nomsg) {
                ElMessage.error(message);
            }
            return Promise.reject(new Error(message));
        }

        return response;
    },
    (error) => Promise.reject(error)
);

export function sendConfiguredRequest({ method, url, headers, query, body, timeout = 10000 }) {
    const requestMethod = method === "POST" ? "POST" : "GET";
    const requestUrl = normalizeRequestUrl(url);
    const requestHeaders = normalizeConfiguredRequestHeaders(headers);
    const requestOptions = {
        method: requestMethod,
        url: requestUrl,
        baseURL: isAbsoluteUrl(requestUrl) ? "" : baseUrl,
        timeout,
    };
    if (hasConfiguredRequestValue(query)) {
        requestOptions.params = query;
    }
    if (requestMethod === "POST" && hasConfiguredRequestValue(body)) {
        requestOptions.data = body;
    }
    if (Object.keys(requestHeaders).length) {
        requestOptions.headers = requestHeaders;
    }
    return axios.request(requestOptions).then((response) => response.data);
}

function normalizeConfiguredRequestHeaders(headers = {}) {
    if (!headers || typeof headers !== "object" || Array.isArray(headers)) return {};
    return Object.fromEntries(
        Object.entries(headers)
            .filter(([, value]) => value !== undefined && value !== null)
            .map(([key, value]) => [key, String(value)]),
    );
}

function hasConfiguredRequestValue(value) {
    if (value === undefined) return false;
    if (value === null) return true;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    if (typeof value === "string") return value.length > 0;
    return true;
}

export default http;
