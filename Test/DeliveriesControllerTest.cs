using System.Text.Json;
using AssetTrackingAPI.Context;
using AssetTrackingAPI.Domain;
using AssetTrackingAPI.Modules.Deliveries.Controllers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

public class DeliveriesControllerTest
{
    [Fact]
    public async Task GetAllReturnsSerializableHistoryWithEmployeeAndEpiCodes()
    {
        var options = new DbContextOptionsBuilder<AssetContext>()
            .UseInMemoryDatabase("delivery-history-" + Guid.NewGuid())
            .Options;

        await using var db = new AssetContext(options);
        var delivery = new Delivery
        {
            EmployeeId = 1,
            Employee = new Employee { Id = 1, Name = "Ana" },
            Items =
            [
                new DeliveryItem
                {
                    EpiItemId = 7,
                    EpiItem = new EpiItem { Id = 7, UniqueCode = "CAP-001" }
                }
            ]
        };
        db.Deliveries.Add(delivery);
        await db.SaveChangesAsync();

        var action = await new DeliveriesController(db).GetAll();
        var result = Assert.IsType<OkObjectResult>(action);
        var json = JsonSerializer.Serialize(result.Value, new JsonSerializerOptions(JsonSerializerDefaults.Web));

        Assert.Contains("\"employeeName\":\"Ana\"", json);
        Assert.Contains("\"uniqueCode\":\"CAP-001\"", json);
    }
}
