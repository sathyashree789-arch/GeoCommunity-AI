import api from "./api";

export const getReports = async () => {

  const response = await api.get("/reports");

  return response.data;

};

export const createReport = async (data: FormData) => {

  const response = await api.post(
    "/reports",
    data,
    {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    }
  );

  

  return response.data;

};