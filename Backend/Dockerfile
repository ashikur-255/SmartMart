# Build stage
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY Backend/SmartMart.sln ./
COPY Backend/SmartMart.Domain/SmartMart.Domain.csproj SmartMart.Domain/
COPY Backend/SmartMart.Application/SmartMart.Application.csproj SmartMart.Application/
COPY Backend/SmartMart.Infrastructure/SmartMart.Infrastructure.csproj SmartMart.Infrastructure/
COPY Backend/SmartMart.API/SmartMart.API.csproj SmartMart.API/
RUN dotnet restore SmartMart.API/SmartMart.API.csproj

COPY Backend/ .
RUN dotnet publish SmartMart.API/SmartMart.API.csproj -c Release -o /app/publish --no-restore

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

EXPOSE 8080
COPY --from=build /app/publish .
ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-8080} dotnet SmartMart.API.dll"]

