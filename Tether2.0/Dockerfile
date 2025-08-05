FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS base
WORKDIR /app
EXPOSE 7136

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
# Since build context is ./Tether2.0, the .csproj is in the root of context
COPY ["./Tether2.0/Tether2.0.csproj", "./"]
RUN dotnet restore "Tether2.0.csproj"
COPY . .
RUN dotnet build "Tether2.0.csproj" -c Release -o /app/build /p:UseAppHost=false

FROM build AS publish
RUN dotnet publish "Tether2.0.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .

# Create directories for uploads and SSL
RUN mkdir -p /app/wwwroot/uploads
RUN mkdir -p /app/ssl-certs

ENTRYPOINT ["dotnet", "Tether2.0.dll"]