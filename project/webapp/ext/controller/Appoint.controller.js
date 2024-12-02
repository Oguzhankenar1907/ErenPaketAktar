sap.ui.define([
    "sap/ui/core/Fragment", 
    "sap/m/MessageToast", 
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/Device",
    "sap/ui/core/format/DateFormat",
    "sap/m/MessageBox",
    "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"
], function (Fragment, MessageToast, Filter, FilterOperator, Device, DateFormat, MessageBox, ValueHelpDialog, JSONModel, BusyIndicator) {
    'use strict';
    return {

        onInit: function () {
            var oDataModel = this.getOwnerComponent().getModel("oDataModel");
            this.oMainModel = this.getOwnerComponent().getModel("mainModel");
            this.getView().setModel(this.oMainModel, "mainModel");
        },

        onAppointButton: function () {
            this.excelSheetsData = [];
            var oView = this.getView();
            if (!this.pDialog) {
                Fragment.load({
                    id: "uploadDialogSet", // Fragment ID
                    name: "com.erenho.project.ext.fragment.appoint", // Fragment yolu
                    type: "XML",
                    controller: this
                }).then((oDialog) => {
                    this.pDialog = oDialog;
                    this.pDialog.open();
                });
            } else {
                var oFileUploader = Fragment.byId("uploadDialogSet", "setUpload"); // Doğru FileUploader ID'sini aldığından emin ol
                this.pDialog.open();
            }
        },

        onBankAccountValueHelp: function (oEvent) {
            var oInput = oEvent.getSource();
            var oModel = this.getView().getModel(); // Model adı varsayılan olarak 'mainModel'
        
            // Value Help Dialog Tanımı
            if (!this._oValueHelpDialog) {
                this._oValueHelpDialog = new ValueHelpDialog({
                    title: "Banka Hesap Tanıtıcısı",
                    supportMultiselect: false,
                    ok: function (oControlEvent) {
                        var aTokens = oControlEvent.getParameter("tokens");
                        if (aTokens.length > 0) {
                            oInput.setValue(aTokens[0].getKey());
                        }
                        this.ok(oControlEvent);
                        this._oValueHelpDialog.close();
                    }.bind(this),
                    cancel: function () {
                        this._oValueHelpDialog.close();
                    }.bind(this)
                });
            }
        
            // Value Help Modelini Ayarlama
            var oColModel = new JSONModel({
                cols: [
                    {label : "Banka hesap tanıtıcısı", template: "BankAccountInternalID"},
                    {label : "House Bank", template: "HouseBank"},
                    {label: "Banka", template: "BankID" },
                    {label : "Hesap türü", template: "BankAccountType"},
                    {label : "Şirket kodu", template: "CompanyCode"},
                    {label : "Hesap tanımı", template: "BankAccountDescription"},
                    {label : "Hesap numarası", template: "BankAccountNumber"},
                    {label : "Para birimi", template: "BankAccountCurrency"},
                    {label : "IBAN", template: "IBAN"},
                    {label : "Banka ülkesi", template: "BankCountry "},
                    {label : "Banka kontrol kodu", template: "BankControlKey"},
                    {label: "Hesap ID", template: "HouseBankAccount"}
                ]
            });
            this._oValueHelpDialog.setModel(oColModel, "columns");
        
            // OData verilerini bağlama
            var oValueHelpTable = this._oValueHelpDialog.getTable();
            oValueHelpTable.setModel(oModel); // Ana modeliniz OData modeli olmalı
            oValueHelpTable.bindRows({
                path: "/I_HouseBankAccountStdVH", // OData Entity set yolu
                key: "HouseBankAccount"
            });
        
            // Dialog'u aç
            this._oValueHelpDialog.open();
        },

        ok: function (oControlEvent) {

            let aData = [];
            let aContext = this.extensionAPI.getSelectedContexts();
            aContext.forEach(element => {
                let data = element.getModel().getObject(element.getPath());
                aData.push(data); 

            });

            var aTokens = oControlEvent.getParameter("tokens");
            if (aTokens.length > 0) {
                var sSelectedKey = aTokens[0].sId; // Seçilen satırın anahtarını al
                
                // ValueHelp tablosundan seçilen satırı al
                var oValueHelpTable = this._oValueHelpDialog.getTable();
                var aContexts = oValueHelpTable.getSelectedContexts(); // Seçilen satırların context'leri
                
                if (aContexts && aContexts.length > 0) {
                    var oSelectedRowData = aContexts[0].getObject(); // Seçilen satırın verisi
                    
                    // Veriyi mainModel'e set et
                    var oMainModel = this.getView().getModel("mainModel");
                    oMainModel.setProperty("/selectedBankAccount", oSelectedRowData.BankAccountInternalID || "");
                    oMainModel.setProperty("/companyCode", oSelectedRowData.CompanyCode || "");
                    oMainModel.setProperty("/accountDescription", oSelectedRowData.BankAccountDescription || "");
                    oMainModel.setProperty("/bankControlCode", oSelectedRowData.BankControlKey || "");
                }
            }
            this._oValueHelpDialog.close();
        }.bind(this),

    };
});
